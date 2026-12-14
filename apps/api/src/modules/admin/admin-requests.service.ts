import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CLIENT_STATUS_BY_QUOTE_STATUS,
  nextRequestStatuses,
  REQUEST_INBOX_FILTERS,
  STAFF_STATUS_LABEL,
  STATUS_NOTE_TO_CLIENT,
  type RequestInboxFilter,
} from '@blindar/contracts';
import type { Prisma, QuoteStatus } from '@blindar/db';
import {
  describeDetails,
  describePlanning,
  describeVisit,
  ENVIRONMENTS,
  getCategory,
  getModelInfo,
  optionLabel,
} from '@blindar/quote-rules';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import { StorageService } from '../storage/storage.service';
import type { ChangeStatusDto, ListRequestsQueryDto } from './admin-requests.dto';

const PAGE_SIZE = 20;

export interface StoredItem {
  quantity?: number;
  widthMm?: number | null;
  heightMm?: number | null;
  description?: string | null;
}

export interface StoredAddress {
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
}

const cm = (mm: number) => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

function titleOf(categorySlug: string, type: string) {
  const category = getCategory(categorySlug);
  const typeName = category ? optionLabel(category.types, type) : type;
  return {
    categoryName: category?.name ?? categorySlug,
    typeName,
    title: category ? `${category.name} — ${typeName}` : typeName,
  };
}

/**
 * Solicitações vistas pela equipe. Diferente do portal, aqui não há filtro por
 * cliente: o acesso é controlado pelas permissões do perfil interno. Toda
 * mudança de estado fica no histórico e na auditoria.
 */
@Injectable()
export class AdminRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListRequestsQueryDto) {
    const page = query.page ?? 1;
    const where: Prisma.QuoteWhereInput = {};
    if (query.filter) {
      where.status = { in: [...REQUEST_INBOX_FILTERS[query.filter]] };
    }
    if (query.category) {
      where.quoteRequest = { categorySlug: query.category };
    }
    if (query.q) {
      where.OR = [
        { number: { contains: query.q, mode: 'insensitive' } },
        { customer: { name: { contains: query.q, mode: 'insensitive' } } },
        { customer: { email: { contains: query.q, mode: 'insensitive' } } },
      ];
    }

    const [total, quotes] = await this.prisma.$transaction([
      this.prisma.quote.count({ where }),
      this.prisma.quote.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true,
          number: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          customer: { select: { name: true } },
          quoteRequest: {
            select: {
              categorySlug: true,
              type: true,
              address: true,
              needsOnSiteMeasurement: true,
              planning: true,
              _count: { select: { attachments: true } },
            },
          },
        },
      }),
    ]);

    return {
      page,
      pageSize: PAGE_SIZE,
      total,
      items: quotes.map((quote) => {
        const request = quote.quoteRequest;
        const address = (request.address ?? {}) as StoredAddress;
        return {
          id: quote.id,
          number: quote.number,
          status: quote.status,
          statusLabel: STAFF_STATUS_LABEL[quote.status],
          categoryId: request.categorySlug,
          type: request.type,
          ...titleOf(request.categorySlug, request.type),
          customerName: quote.customer.name,
          city: [address.city, address.state].filter(Boolean).join(' / ') || undefined,
          needsOnSiteMeasurement: request.needsOnSiteMeasurement,
          timeline: describePlanning(request.planning)[0]?.value,
          attachmentCount: request._count.attachments,
          createdAt: quote.createdAt.toISOString(),
          updatedAt: quote.updatedAt.toISOString(),
        };
      }),
    };
  }

  /** Quantas solicitações há em cada filtro da caixa de entrada. */
  async summary() {
    const groups = await this.prisma.quote.groupBy({ by: ['status'], _count: { _all: true } });
    const byStatus = new Map(groups.map((group) => [group.status, group._count._all]));
    const filters = Object.fromEntries(
      (Object.keys(REQUEST_INBOX_FILTERS) as RequestInboxFilter[]).map((filter) => [
        filter,
        REQUEST_INBOX_FILTERS[filter].reduce((sum, status) => sum + (byStatus.get(status) ?? 0), 0),
      ]),
    ) as Record<RequestInboxFilter, number>;
    return { filters, total: groups.reduce((sum, group) => sum + group._count._all, 0) };
  }

  async detail(user: AuthenticatedUser, id: string, client: ClientInfo) {
    const quote = await this.prisma.quote.findUnique({
      where: { id },
      select: {
        id: true,
        number: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        customer: {
          select: {
            id: true,
            type: true,
            name: true,
            legalName: true,
            email: true,
            phone: true,
            _count: { select: { quotes: true } },
          },
        },
        quoteRequest: {
          select: {
            categorySlug: true,
            type: true,
            environment: true,
            details: true,
            items: true,
            needsOnSiteMeasurement: true,
            address: true,
            planning: true,
            visitPreferences: true,
            notes: true,
            attachments: {
              orderBy: { createdAt: 'asc' },
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                visibility: true,
                createdAt: true,
              },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          select: {
            fromStatus: true,
            toStatus: true,
            note: true,
            changedById: true,
            createdAt: true,
          },
        },
      },
    });
    if (!quote) {
      throw new NotFoundException('Solicitação não encontrada.');
    }

    // Quem mudou cada estado: nome da pessoa da equipe ou "Cliente"
    const authorIds = [
      ...new Set(quote.statusHistory.map((entry) => entry.changedById).filter(Boolean)),
    ] as string[];
    const authors = await this.prisma.user.findMany({
      where: { id: { in: authorIds } },
      select: { id: true, name: true, customer: { select: { id: true } } },
    });
    const authorName = new Map(
      authors.map((author) => [author.id, author.customer ? 'Cliente' : author.name]),
    );

    const request = quote.quoteRequest;
    const category = getCategory(request.categorySlug);
    const model = category ? getModelInfo(category.id, request.type) : undefined;

    await this.audit.record({
      action: 'admin.solicitacao.visualizada',
      actorId: user.id,
      entity: 'Quote',
      entityId: quote.id,
      client,
    });

    return {
      id: quote.id,
      number: quote.number,
      status: quote.status,
      statusLabel: STAFF_STATUS_LABEL[quote.status],
      clientStatus: CLIENT_STATUS_BY_QUOTE_STATUS[quote.status],
      createdAt: quote.createdAt.toISOString(),
      updatedAt: quote.updatedAt.toISOString(),
      categoryId: request.categorySlug,
      type: request.type,
      ...titleOf(request.categorySlug, request.type),
      modelDescription: model?.description,
      environment: optionLabel(ENVIRONMENTS, request.environment),
      details: category ? describeDetails(category, request.details) : [],
      technicalNote: category?.technicalNote,
      needsOnSiteMeasurement: request.needsOnSiteMeasurement,
      items: ((request.items ?? []) as StoredItem[]).map((item) => ({
        quantity: item.quantity ?? 1,
        description: item.description ?? undefined,
        measures:
          item.widthMm && item.heightMm
            ? `${cm(item.widthMm)} × ${cm(item.heightMm)} cm`
            : undefined,
      })),
      address: request.address as StoredAddress,
      planning: describePlanning(request.planning),
      visit: describeVisit(request.visitPreferences),
      notes: request.notes ?? undefined,
      customer: {
        name: quote.customer.name,
        legalName: quote.customer.legalName ?? undefined,
        isCompany: quote.customer.type === 'PESSOA_JURIDICA',
        email: quote.customer.email,
        phone: quote.customer.phone ?? undefined,
        requestCount: quote.customer._count.quotes,
      },
      attachments: request.attachments.map((file) => ({
        id: file.id,
        name: file.originalName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        sentByClient: file.visibility === 'CLIENTE',
        createdAt: file.createdAt.toISOString(),
      })),
      history: quote.statusHistory.map((entry) => ({
        from: entry.fromStatus ?? undefined,
        to: entry.toStatus,
        label: STAFF_STATUS_LABEL[entry.toStatus],
        note: entry.note ?? undefined,
        by: entry.changedById ? (authorName.get(entry.changedById) ?? 'Equipe') : 'Sistema',
        at: entry.createdAt.toISOString(),
      })),
      nextStatuses: nextRequestStatuses(quote.status).map((status) => ({
        status,
        label: STAFF_STATUS_LABEL[status],
        noteRequired: STATUS_NOTE_TO_CLIENT.includes(status),
      })),
    };
  }

  async changeStatus(
    user: AuthenticatedUser,
    id: string,
    dto: ChangeStatusDto,
    client: ClientInfo,
  ) {
    if (!nextRequestStatuses(dto.from).includes(dto.to)) {
      throw new BadRequestException('Essa mudança de estado não é permitida nesta fase.');
    }
    const note = dto.note?.trim() || undefined;
    if (STATUS_NOTE_TO_CLIENT.includes(dto.to) && (note?.length ?? 0) < 10) {
      throw new BadRequestException(
        dto.to === 'CANCELADO'
          ? 'Escreva o motivo do cancelamento (o cliente recebe esta mensagem).'
          : 'Escreva o que o cliente precisa informar (ele recebe esta mensagem).',
      );
    }

    const quote = await this.prisma.$transaction(async (tx) => {
      // Só muda se ainda estiver no estado que a pessoa viu: duas pessoas da
      // equipe na mesma solicitação não se sobrescrevem
      const updated = await tx.quote.updateMany({
        where: { id, status: dto.from },
        data: { status: dto.to },
      });
      if (updated.count === 0) {
        const exists = await tx.quote.count({ where: { id } });
        if (exists === 0) {
          throw new NotFoundException('Solicitação não encontrada.');
        }
        throw new ConflictException(
          'O estado desta solicitação mudou enquanto você olhava. Atualize a página.',
        );
      }
      await tx.quoteStatusHistory.create({
        data: {
          quoteId: id,
          fromStatus: dto.from,
          toStatus: dto.to,
          changedById: user.id,
          note: note ?? null,
        },
      });
      return tx.quote.findUniqueOrThrow({
        where: { id },
        select: {
          number: true,
          customer: { select: { name: true, email: true, user: { select: { email: true } } } },
        },
      });
    });

    await this.audit.record({
      action: 'admin.solicitacao.status',
      actorId: user.id,
      entity: 'Quote',
      entityId: id,
      client,
      metadata: { de: dto.from, para: dto.to },
    });

    if (note && (dto.to === 'AGUARDANDO_INFORMACOES' || dto.to === 'CANCELADO')) {
      await this.mail.sendRequestStatusUpdate(
        quote.customer.user?.email ?? quote.customer.email,
        quote.customer.name,
        quote.number,
        dto.to === 'CANCELADO' ? 'CANCELADO' : 'INFORMACOES',
        note,
        id,
      );
    }

    return { status: dto.to as QuoteStatus, statusLabel: STAFF_STATUS_LABEL[dto.to] };
  }

  /** Download de anexo de uma solicitação, com registro de quem baixou. */
  async attachment(
    user: AuthenticatedUser,
    quoteId: string,
    attachmentId: string,
    client: ClientInfo,
  ) {
    const file = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, quoteRequest: { quote: { id: quoteId } } },
      select: { id: true, storageKey: true, originalName: true, mimeType: true },
    });
    if (!file) {
      throw new NotFoundException('Arquivo não encontrado.');
    }
    await this.audit.record({
      action: 'admin.anexo.baixado',
      actorId: user.id,
      entity: 'Attachment',
      entityId: file.id,
      client,
    });
    const { stream, size } = await this.storage.read(file.storageKey);
    return { stream, size, name: file.originalName, mimeType: file.mimeType };
  }
}
