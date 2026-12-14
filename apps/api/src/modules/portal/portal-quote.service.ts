import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { CLIENT_STATUS_BY_QUOTE_STATUS, type ClientQuoteStatus } from '@blindar/contracts';
import { Prisma, type QuoteStatus } from '@blindar/db';
import { ENVIRONMENTS, getCategory, optionLabel, TECHNICAL_GUIDANCE } from '@blindar/quote-rules';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { StorageService } from '../storage/storage.service';
import type { DecisionDto } from './portal.dto';

/** Estados em que o cliente pode aprovar ou recusar a versão emitida. */
const DECIDABLE: QuoteStatus[] = ['ORCAMENTO_ENVIADO', 'AGUARDANDO_APROVACAO'];

interface StoredItem {
  quantity?: number;
  widthMm?: number | null;
  heightMm?: number | null;
  description?: string | null;
}

const cm = (mm: number) => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const measures = (widthMm?: number | null, heightMm?: number | null) =>
  widthMm && heightMm ? `${cm(widthMm)} × ${cm(heightMm)} cm` : undefined;

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

/**
 * Orçamentos vistos pelo cliente. Toda consulta exige que o orçamento seja do
 * cliente da sessão; dados internos (custos, margens, fornecedores) nunca são
 * selecionados.
 */
@Injectable()
export class PortalQuoteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  private customerIdOf(user: AuthenticatedUser): string {
    if (!user.customerId) {
      throw new ForbiddenException('Conta sem cadastro de cliente.');
    }
    return user.customerId;
  }

  async detail(user: AuthenticatedUser, id: string) {
    const quote = await this.prisma.quote.findFirst({
      where: { id, customerId: this.customerIdOf(user) },
      select: {
        id: true,
        number: true,
        status: true,
        updatedAt: true,
        quoteRequest: {
          select: {
            categorySlug: true,
            type: true,
            environment: true,
            details: true,
            items: true,
            needsOnSiteMeasurement: true,
            createdAt: true,
            attachments: {
              where: { visibility: 'CLIENTE' },
              orderBy: { createdAt: 'asc' },
              select: { id: true, originalName: true, sizeBytes: true, mimeType: true },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          select: { toStatus: true, note: true, createdAt: true },
        },
        versions: {
          where: { state: 'EMITIDA' },
          orderBy: { version: 'desc' },
          take: 1,
          select: {
            version: true,
            finalPrice: true,
            validUntil: true,
            issuedAt: true,
            paymentTerms: true,
            deliveryEstimate: true,
            warranty: true,
            notes: true,
            commercialSnapshot: true,
            pdfAttachmentId: true,
            approval: { select: { decision: true, decidedAt: true, reason: true } },
            items: {
              orderBy: { position: 'asc' },
              select: {
                description: true,
                quantity: true,
                widthMm: true,
                heightMm: true,
                specification: true,
                totalPrice: true,
                measureSource: true,
              },
            },
          },
        },
      },
    });
    if (!quote) {
      throw new NotFoundException('Orçamento não encontrado.');
    }

    const request = quote.quoteRequest;
    const category = getCategory(request.categorySlug);
    const typeName = category ? optionLabel(category.types, request.type) : request.type;
    const version = quote.versions[0];

    // Sem proposta emitida, o cliente vê o que pediu (com as especificações escolhidas)
    const requestSpecs: string[] = [];
    if (category) {
      requestSpecs.push(`Ambiente: ${optionLabel(ENVIRONMENTS, request.environment)}`);
      const details = (request.details ?? {}) as Record<string, unknown>;
      for (const field of category.fields) {
        const value = details[field.id];
        if (field.kind === 'boolean') {
          if (value === true) {
            requestSpecs.push(field.label);
          }
        } else if (field.kind === 'select' && typeof value === 'string' && value) {
          requestSpecs.push(
            `${field.label}: ${value === TECHNICAL_GUIDANCE ? 'orientação técnica' : optionLabel(field.options, value)}`,
          );
        } else if (field.kind === 'number' && value !== undefined && value !== '') {
          requestSpecs.push(`${field.label}: ${String(value)}`);
        }
      }
    }

    const items = version
      ? version.items.map((item) => ({
          description: item.description,
          specs: stringList((item.specification as { display?: unknown } | null)?.display),
          quantity: item.quantity,
          measures: measures(item.widthMm, item.heightMm),
          total: item.totalPrice.toFixed(2),
        }))
      : ((request.items ?? []) as StoredItem[]).map((item) => ({
          description: item.description ? `${typeName} — ${item.description}` : typeName,
          specs: requestSpecs,
          quantity: item.quantity ?? 1,
          measures: measures(item.widthMm, item.heightMm) ?? 'Medidas na visita técnica',
          total: '0',
        }));

    // Linha do tempo no vocabulário do cliente, sem repetir etapas seguidas
    const timeline: { status: ClientQuoteStatus; at: string }[] = [];
    for (const entry of quote.statusHistory) {
      const status = CLIENT_STATUS_BY_QUOTE_STATUS[entry.toStatus];
      if (timeline.at(-1)?.status !== status) {
        timeline.push({ status, at: entry.createdAt.toISOString() });
      }
    }

    const pendingQuestion =
      quote.status === 'AGUARDANDO_INFORMACOES'
        ? ([...quote.statusHistory]
            .reverse()
            .find((entry) => entry.toStatus === 'AGUARDANDO_INFORMACOES')?.note ??
          'Nossa equipe precisa de mais informações. Fale com o atendimento.')
        : undefined;

    const expired = version?.validUntil ? version.validUntil < new Date() : false;
    const snapshot = (version?.commercialSnapshot ?? {}) as { servicesIncluded?: unknown };

    return {
      id: quote.id,
      number: quote.number,
      title: category ? `${category.name} — ${typeName}` : typeName,
      categoryId: request.categorySlug,
      status: CLIENT_STATUS_BY_QUOTE_STATUS[quote.status],
      requestedAt: request.createdAt.toISOString(),
      updatedAt: quote.updatedAt.toISOString(),
      total: version ? version.finalPrice.toFixed(2) : undefined,
      validUntil: version?.validUntil?.toISOString(),
      versionLabel: version ? `Versão ${version.version}` : undefined,
      issuedAt: version?.issuedAt?.toISOString(),
      items,
      servicesIncluded: stringList(snapshot.servicesIncluded),
      paymentTerms: version?.paymentTerms ?? undefined,
      deliveryEstimate: version?.deliveryEstimate ?? undefined,
      warranty: version?.warranty ?? undefined,
      notes: version?.notes ?? undefined,
      measuresArePreliminary:
        !version || version.items.some((item) => item.measureSource === 'PRELIMINAR'),
      timeline,
      canDecide: Boolean(
        version && !version.approval && DECIDABLE.includes(quote.status) && !expired,
      ),
      decision: version?.approval
        ? {
            kind: version.approval.decision,
            at: version.approval.decidedAt.toISOString(),
            reason: version.approval.reason ?? undefined,
          }
        : undefined,
      pdfUrl: version?.pdfAttachmentId
        ? `/api/portal/attachments/${version.pdfAttachmentId}`
        : undefined,
      pendingQuestion,
      attachments: request.attachments.map((file) => ({
        id: file.id,
        name: file.originalName,
        sizeBytes: file.sizeBytes,
        mimeType: file.mimeType,
      })),
    };
  }

  /**
   * Aprovação ou recusa. Vale só para a versão emitida mais recente, uma única
   * vez (a tabela de aprovações aceita uma decisão por versão), e registra IP,
   * navegador e o hash do documento aceito.
   */
  async decide(user: AuthenticatedUser, id: string, dto: DecisionDto, client: ClientInfo) {
    const customerId = this.customerIdOf(user);
    if (dto.decision === 'APROVADO' && dto.acceptedTerms !== true) {
      throw new BadRequestException('Para aprovar, confirme que leu e aceita a proposta.');
    }
    if (dto.decision === 'RECUSADO' && (dto.reason?.trim().length ?? 0) < 5) {
      throw new BadRequestException('Conte em poucas palavras o motivo da recusa.');
    }

    const result = await this.prisma
      .$transaction(async (tx) => {
        const quote = await tx.quote.findFirst({
          where: { id, customerId },
          select: {
            id: true,
            number: true,
            status: true,
            versions: {
              where: { state: 'EMITIDA' },
              orderBy: { version: 'desc' },
              take: 1,
              select: {
                id: true,
                validUntil: true,
                pdfSha256: true,
                commercialSnapshot: true,
                approval: { select: { id: true } },
              },
            },
          },
        });
        if (!quote) {
          throw new NotFoundException('Orçamento não encontrado.');
        }
        const version = quote.versions[0];
        const expired = version?.validUntil ? version.validUntil < new Date() : false;
        if (!version || version.approval || !DECIDABLE.includes(quote.status) || expired) {
          throw new ConflictException(
            expired
              ? 'A validade desta proposta terminou. Fale com o atendimento para receber uma nova.'
              : 'Esta proposta não está disponível para decisão.',
          );
        }

        const toStatus: QuoteStatus = dto.decision === 'APROVADO' ? 'APROVADO' : 'RECUSADO';
        await tx.quoteApproval.create({
          data: {
            quoteVersionId: version.id,
            decision: dto.decision,
            decidedByUserId: user.id,
            reason: dto.reason?.trim() || null,
            termsSha256:
              version.pdfSha256 ??
              createHash('sha256').update(JSON.stringify(version.commercialSnapshot)).digest('hex'),
            ipAddress: client.ip,
            userAgent: client.userAgent,
          },
        });
        await tx.quote.update({ where: { id: quote.id }, data: { status: toStatus } });
        await tx.quoteStatusHistory.create({
          data: {
            quoteId: quote.id,
            fromStatus: quote.status,
            toStatus,
            changedById: user.id,
            note:
              dto.decision === 'RECUSADO' ? dto.reason?.trim() : 'Aprovado pelo cliente no portal',
          },
        });
        if (dto.decision === 'APROVADO') {
          await tx.project.create({ data: { quoteId: quote.id } });
        }
        return { quoteId: quote.id, number: quote.number, decision: dto.decision };
      })
      .catch((error: unknown) => {
        // Dois cliques simultâneos: a segunda decisão esbarra na restrição de unicidade
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictException('Esta proposta já recebeu uma decisão.');
        }
        throw error;
      });

    await this.audit.record({
      action:
        result.decision === 'APROVADO' ? 'portal.proposta.aprovada' : 'portal.proposta.recusada',
      actorId: user.id,
      entity: 'Quote',
      entityId: result.quoteId,
      client,
    });
    await this.mail.sendDecisionRecorded(
      user.email,
      user.name,
      result.number,
      result.decision,
      result.quoteId,
    );
    return { status: CLIENT_STATUS_BY_QUOTE_STATUS[result.decision] };
  }

  /** Download de anexo: só do próprio cliente e só os marcados como visíveis para ele. */
  async attachment(user: AuthenticatedUser, id: string) {
    const customerId = this.customerIdOf(user);
    const file = await this.prisma.attachment.findFirst({
      where: {
        id,
        visibility: 'CLIENTE',
        OR: [{ customerId }, { quote: { customerId } }, { quoteRequest: { customerId } }],
      },
      select: { storageKey: true, originalName: true, mimeType: true },
    });
    if (!file) {
      throw new NotFoundException('Arquivo não encontrado.');
    }
    const { stream, size } = await this.storage.read(file.storageKey);
    return { stream, size, name: file.originalName, mimeType: file.mimeType };
  }
}
