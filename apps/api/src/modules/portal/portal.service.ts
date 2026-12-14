import { ForbiddenException, Injectable } from '@nestjs/common';
import { CLIENT_STATUS_BY_QUOTE_STATUS } from '@blindar/contracts';
import type { ProjectStatus } from '@blindar/db';
import { getCategory, optionLabel } from '@blindar/quote-rules';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { PrivacyRequestDto, SupportRequestDto, UpdateProfileDto } from './portal.dto';

const PROJECT_STAGES: { status: ProjectStatus; label: string }[] = [
  { status: 'AGUARDANDO_MEDICAO', label: 'Medição técnica' },
  { status: 'EM_FABRICACAO', label: 'Em fabricação' },
  { status: 'INSTALACAO_AGENDADA', label: 'Instalação agendada' },
  { status: 'EM_INSTALACAO', label: 'Em instalação' },
  { status: 'CONCLUIDO', label: 'Concluído' },
];

/**
 * Dados do portal. Toda consulta filtra pelo cliente da sessão no próprio
 * "where": o cliente nunca informa IDs de cliente, e dados internos (custos,
 * margens, fornecedores) nunca são selecionados.
 */
@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private customerIdOf(user: AuthenticatedUser): string {
    if (!user.customerId) {
      throw new ForbiddenException('Conta sem cadastro de cliente.');
    }
    return user.customerId;
  }

  async profile(user: AuthenticatedUser) {
    const customer = await this.prisma.customer.findUniqueOrThrow({
      where: { id: this.customerIdOf(user) },
      select: { name: true, email: true, phone: true, type: true, legalName: true, document: true },
    });
    return {
      name: customer.name,
      email: user.email,
      phone: customer.phone ?? undefined,
      company:
        customer.type === 'PESSOA_JURIDICA' && customer.legalName && customer.document
          ? { legalName: customer.legalName, cnpj: customer.document }
          : undefined,
    };
  }

  async updateProfile(user: AuthenticatedUser, dto: UpdateProfileDto, client: ClientInfo) {
    const customerId = this.customerIdOf(user);
    await this.prisma.$transaction([
      this.prisma.customer.update({
        where: { id: customerId },
        data: {
          name: dto.name,
          phone: dto.phone,
          type: dto.isCompany ? 'PESSOA_JURIDICA' : 'PESSOA_FISICA',
          legalName: dto.isCompany ? dto.legalName : null,
          document: dto.isCompany ? dto.cnpj : null,
        },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { name: dto.name, phone: dto.phone },
      }),
    ]);
    await this.audit.record({
      action: 'portal.perfil.atualizado',
      actorId: user.id,
      entity: 'Customer',
      entityId: customerId,
      client,
    });
    return this.profile(user);
  }

  async quotes(user: AuthenticatedUser) {
    const quotes = await this.prisma.quote.findMany({
      where: { customerId: this.customerIdOf(user) },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        number: true,
        status: true,
        updatedAt: true,
        quoteRequest: { select: { categorySlug: true, type: true, createdAt: true } },
        // Só versões emitidas, e só os campos comerciais
        versions: {
          where: { state: 'EMITIDA' },
          orderBy: { version: 'desc' },
          take: 1,
          select: { finalPrice: true, validUntil: true },
        },
      },
    });

    return quotes.map((quote) => {
      const category = getCategory(quote.quoteRequest.categorySlug);
      const version = quote.versions[0];
      const typeName = category
        ? optionLabel(category.types, quote.quoteRequest.type)
        : quote.quoteRequest.type;
      return {
        id: quote.id,
        number: quote.number,
        title: category ? `${category.name} — ${typeName}` : typeName,
        categoryId: quote.quoteRequest.categorySlug,
        status: CLIENT_STATUS_BY_QUOTE_STATUS[quote.status],
        requestedAt: quote.quoteRequest.createdAt.toISOString(),
        updatedAt: quote.updatedAt.toISOString(),
        total: version ? version.finalPrice.toFixed(2) : undefined,
        validUntil: version?.validUntil?.toISOString(),
      };
    });
  }

  async projects(user: AuthenticatedUser) {
    const projects = await this.prisma.project.findMany({
      where: { quote: { customerId: this.customerIdOf(user) } },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        status: true,
        quote: {
          select: { number: true, quoteRequest: { select: { categorySlug: true, address: true } } },
        },
        events: {
          where: { visibleToCustomer: true },
          orderBy: { occurredAt: 'desc' },
          take: 1,
          select: { title: true },
        },
      },
    });

    return projects.map((project) => {
      const current = PROJECT_STAGES.findIndex((stage) => stage.status === project.status);
      const address = project.quote.quoteRequest.address as {
        street?: string;
        number?: string;
        city?: string;
      };
      return {
        id: project.id,
        quoteNumber: project.quote.number,
        title: getCategory(project.quote.quoteRequest.categorySlug)?.name ?? 'Projeto',
        address: [address.street, address.number, address.city].filter(Boolean).join(', '),
        stages: PROJECT_STAGES.map((stage, index) => ({
          label: stage.label,
          done: project.status === 'CONCLUIDO' || (current >= 0 && index < current),
        })),
        nextStep: project.events[0]?.title,
      };
    });
  }

  async createSupportRequest(user: AuthenticatedUser, dto: SupportRequestDto, client: ClientInfo) {
    const request = await this.prisma.supportRequest.create({
      data: {
        customerId: this.customerIdOf(user),
        subject: dto.subject,
        quoteNumber: dto.quoteNumber || null,
        message: dto.message,
      },
      select: { id: true },
    });
    await this.audit.record({
      action: 'portal.atendimento.aberto',
      actorId: user.id,
      entity: 'SupportRequest',
      entityId: request.id,
      client,
    });
    return { id: request.id };
  }

  /** Pedido LGPD. Um pedido aberto do mesmo tipo não é duplicado. */
  async createPrivacyRequest(user: AuthenticatedUser, dto: PrivacyRequestDto, client: ClientInfo) {
    const customerId = this.customerIdOf(user);
    const open = await this.prisma.dataSubjectRequest.findFirst({
      where: { userId: user.id, kind: dto.kind, status: { in: ['ABERTO', 'EM_ANDAMENTO'] } },
      select: { id: true },
    });
    if (open) {
      return { id: open.id, alreadyOpen: true };
    }
    const request = await this.prisma.dataSubjectRequest.create({
      data: { userId: user.id, customerId, kind: dto.kind, details: dto.details || null },
      select: { id: true },
    });
    await this.audit.record({
      action: 'portal.lgpd.pedido',
      actorId: user.id,
      entity: 'DataSubjectRequest',
      entityId: request.id,
      client,
      metadata: { tipo: dto.kind },
    });
    return { id: request.id, alreadyOpen: false };
  }
}
