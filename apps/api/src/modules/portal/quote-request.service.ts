import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '@blindar/db';
import {
  ATTACHMENT_RULES,
  buildQuoteRequestSchema,
  getCategory,
  optionLabel,
  toMillimeters,
} from '@blindar/quote-rules';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { detectFileType, safeDisplayName } from '../storage/file-signature';
import { StorageService } from '../storage/storage.service';

/** Arquivo recebido do formulário (memória, antes de validar). */
export interface IncomingFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

const MAX_NUMBER_ATTEMPTS = 3;

/**
 * Cria a solicitação de orçamento do portal. A validação é a mesma do
 * formulário (@blindar/quote-rules), refeita aqui no servidor. Medidas viram
 * milímetros e ficam marcadas como preliminares.
 */
@Injectable()
export class QuoteRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  async create(
    user: AuthenticatedUser,
    rawData: unknown,
    files: IncomingFile[],
    client: ClientInfo,
  ) {
    if (!user.customerId) {
      throw new ForbiddenException('Conta sem cadastro de cliente.');
    }
    const customerId = user.customerId;

    // 1. Dados do formulário
    let parsed: unknown;
    try {
      parsed = typeof rawData === 'string' ? JSON.parse(rawData) : undefined;
    } catch {
      parsed = undefined;
    }
    const category = getCategory(
      (parsed as { category?: unknown } | undefined)?.category as string,
    );
    if (!category) {
      throw new BadRequestException('Categoria inválida.');
    }
    const result = buildQuoteRequestSchema(category).safeParse(parsed);
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map((issue) => issue.message));
    }
    const data = result.data;

    // 2. Arquivos: quantidade, tamanho e tipo real pelo conteúdo
    if (files.length > ATTACHMENT_RULES.maxFiles) {
      throw new BadRequestException(`Envie no máximo ${ATTACHMENT_RULES.maxFiles} arquivos.`);
    }
    const checked = files.map((file) => {
      const type = detectFileType(file.buffer);
      if (!type || file.size > ATTACHMENT_RULES.maxBytes || file.size === 0) {
        throw new BadRequestException(
          `O arquivo "${safeDisplayName(file.originalname, 'arquivo')}" não é uma foto ou PDF válido de até 10 MB.`,
        );
      }
      return {
        ...type,
        buffer: file.buffer,
        size: file.size,
        name: safeDisplayName(file.originalname, type.extension),
        sha256: createHash('sha256').update(file.buffer).digest('hex'),
        storageKey: `clientes/${customerId}/${randomUUID()}.${type.extension}`,
      };
    });

    // 3. Grava os arquivos antes do banco: se o banco falhar, sobra só um arquivo órfão,
    //    nunca um registro apontando para arquivo inexistente
    for (const file of checked) {
      await this.storage.put(file.storageKey, file.buffer);
    }

    const items = data.items.map((item) => ({
      quantity: item.quantity,
      widthMm: item.width === undefined ? null : toMillimeters(item.width, data.unit),
      heightMm: item.height === undefined ? null : toMillimeters(item.height, data.unit),
      description: item.description || null,
    }));

    const quote = await this.withNewNumber((number) =>
      this.prisma.$transaction(async (tx) => {
        const request = await tx.quoteRequest.create({
          data: {
            number,
            customerId,
            categorySlug: category.id,
            type: data.type,
            environment: data.environment,
            details: data.details,
            items,
            needsOnSiteMeasurement:
              data.needsOnSiteMeasurement || category.measurement.requiresOnSiteMeasurement,
            address: data.address,
            planning: data.planning,
            visitPreferences: data.visit,
            notes: data.notes || null,
            createdById: user.id,
            attachments: {
              create: checked.map((file) => ({
                customerId,
                storageKey: file.storageKey,
                originalName: file.name,
                mimeType: file.mimeType,
                sizeBytes: file.size,
                sha256: file.sha256,
                visibility: 'CLIENTE' as const,
                uploadedById: user.id,
              })),
            },
          },
        });
        return tx.quote.create({
          data: {
            number,
            customerId,
            quoteRequestId: request.id,
            status: 'SOLICITACAO_RECEBIDA',
            statusHistory: { create: { toStatus: 'SOLICITACAO_RECEBIDA', changedById: user.id } },
          },
          select: { id: true, number: true },
        });
      }),
    );

    await this.audit.record({
      action: 'portal.solicitacao.criada',
      actorId: user.id,
      entity: 'Quote',
      entityId: quote.id,
      client,
      metadata: { categoria: category.id, anexos: checked.length },
    });
    await this.mail.sendQuoteRequestReceived(
      user.email,
      user.name,
      quote.number,
      `${category.name} — ${optionLabel(category.types, data.type)}`,
      quote.id,
    );

    return { id: quote.id, number: quote.number };
  }

  /** Número sequencial por ano (BV-2026-000001). Em caso de corrida, tenta o próximo. */
  private async withNewNumber<T>(create: (number: string) => Promise<T>): Promise<T> {
    const prefix = `BV-${new Date().getFullYear()}-`;
    for (let attempt = 1; ; attempt += 1) {
      const last = await this.prisma.quote.findFirst({
        where: { number: { startsWith: prefix } },
        orderBy: { number: 'desc' },
        select: { number: true },
      });
      const sequence = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
      try {
        return await create(`${prefix}${String(sequence).padStart(6, '0')}`);
      } catch (error) {
        const duplicate =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
        if (!duplicate || attempt >= MAX_NUMBER_ATTEMPTS) {
          throw error;
        }
      }
    }
  }
}
