/**
 * Portal do cliente contra um PostgreSQL real: solicitação com foto, isolamento
 * entre clientes, download de anexos e decisão sobre a proposta.
 */
import 'reflect-metadata';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as argon2 from 'argon2';
import { PERMISSIONS } from '@blindar/contracts';
import { PrismaClient } from '@blindar/db';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { MAILER, type Mailer, type MailMessage } from '../src/modules/mail/mailer';
import { testEnv } from './test-env';

class SilentMailer implements Mailer {
  readonly messages: MailMessage[] = [];
  async send(message: MailMessage): Promise<void> {
    this.messages.push(message);
  }
}

const DOMAIN = '@portal.teste.blindar.local';
const ANA = `ana${DOMAIN}`;
const BRUNO = `bruno${DOMAIN}`;
const PASSWORD = 'uma frase longa e segura 2026';
// PNG 1×1 válido
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const pedido = {
  category: 'box-banheiro',
  type: 'correr',
  environment: 'banheiro',
  details: { corVidro: 'incolor', acabamentoFerragens: 'preto-fosco' },
  unit: 'cm',
  needsOnSiteMeasurement: false,
  items: [{ quantity: 1, width: 120, height: 190, description: 'Banheiro social' }],
  address: {
    cep: '01310-100',
    street: 'Rua de Teste',
    number: '100',
    district: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  notes: 'Pedido criado pelo teste automatizado.',
  planning: { timeline: '30-dias', budgetRange: '2-5k' },
  visit: { days: ['seg', 'qua'], periods: ['manha'], contactPreference: 'whatsapp' },
};

describe('Portal do cliente (E2E com banco)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;

  async function cleanup() {
    const customers = { customer: { email: { endsWith: DOMAIN } } };
    const quotes = { quote: customers };
    await prisma.quoteApproval.deleteMany({ where: { quoteVersion: quotes } });
    await prisma.project.deleteMany({ where: quotes });
    await prisma.quoteItem.deleteMany({ where: { quoteVersion: quotes } });
    await prisma.quoteVersion.deleteMany({ where: quotes });
    await prisma.costConfiguration.deleteMany({ where: { note: 'teste-portal' } });
    await prisma.quoteStatusHistory.deleteMany({ where: quotes });
    await prisma.attachment.deleteMany({ where: customers });
    await prisma.quote.deleteMany({ where: customers });
    await prisma.quoteRequest.deleteMany({ where: customers });
    await prisma.supportRequest.deleteMany({ where: customers });
    const ids = (
      await prisma.customer.findMany({
        where: { email: { endsWith: DOMAIN } },
        select: { id: true },
      })
    ).map((customer) => customer.id);
    await prisma.dataSubjectRequest.deleteMany({ where: { customerId: { in: ids } } });
    await prisma.customer.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  }

  async function createClient(email: string, name: string) {
    const role = await prisma.role.upsert({
      where: { code: 'CLIENTE' },
      update: {},
      create: { code: 'CLIENTE', name: 'Cliente' },
    });
    const permission = await prisma.permission.upsert({
      where: { code: PERMISSIONS.PORTAL_ACCESS },
      update: {},
      create: { code: PERMISSIONS.PORTAL_ACCESS },
    });
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      update: {},
      create: { roleId: role.id, permissionId: permission.id },
    });
    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }),
        status: 'ATIVO',
        emailVerifiedAt: new Date(),
        roles: { create: { roleId: role.id } },
        customer: { create: { name, email } },
      },
    });
  }

  async function loggedAgent(email: string) {
    const agent = request.agent(app.getHttpServer());
    const csrf = (await agent.get('/api/auth/csrf').expect(200)).body.csrfToken as string;
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email, password: PASSWORD })
      .expect(200);
    return { agent, csrf };
  }

  beforeAll(async () => {
    const env = testEnv({ STORAGE_DIR: mkdtempSync(join(tmpdir(), 'blindar-anexos-')) });
    prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
    await cleanup();
    await createClient(ANA, 'Ana Teste');
    await createClient(BRUNO, 'Bruno Teste');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule.forRoot(env)] })
      .overrideProvider(MAILER)
      .useValue(new SilentMailer())
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
    configureApp(app, env);
    await app.init();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
    await app.close();
  });

  it('do pedido à aprovação, com isolamento entre clientes', async () => {
    const ana = await loggedAgent(ANA);
    const bruno = await loggedAgent(BRUNO);

    // Arquivo com nome de imagem mas conteúdo de texto é recusado
    await ana.agent
      .post('/api/portal/quote-requests')
      .set('x-csrf-token', ana.csrf)
      .field('data', JSON.stringify(pedido))
      .attach('files', Buffer.from('<script>alert(1)</script>'), 'foto.png')
      .expect(400);

    // Dados incompletos são recusados pela mesma validação do formulário
    await ana.agent
      .post('/api/portal/quote-requests')
      .set('x-csrf-token', ana.csrf)
      .field('data', JSON.stringify({ ...pedido, type: '' }))
      .expect(400);

    const created = await ana.agent
      .post('/api/portal/quote-requests')
      .set('x-csrf-token', ana.csrf)
      .field('data', JSON.stringify(pedido))
      .attach('files', PNG, 'sala.png')
      .expect(201);
    expect(created.body.number).toMatch(/^BV-\d{4}-\d{6}$/);
    const quoteId = created.body.id as string;

    const stored = await prisma.quoteRequest.findFirstOrThrow({
      where: { quote: { id: quoteId } },
    });
    expect(stored.visitPreferences).toEqual({
      days: ['seg', 'qua'],
      periods: ['manha'],
      contactPreference: 'whatsapp',
    });
    expect(stored.items).toEqual([
      { quantity: 1, widthMm: 1200, heightMm: 1900, description: 'Banheiro social' },
    ]);

    const list = await ana.agent.get('/api/portal/quotes').expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].status).toBe('RECEBIDA');

    const detail = await ana.agent.get(`/api/portal/quotes/${quoteId}`).expect(200);
    expect(detail.body.items[0].measures).toBe('120 × 190 cm');
    expect(detail.body.measuresArePreliminary).toBe(true);
    expect(detail.body.canDecide).toBe(false);
    expect(detail.body.attachments).toHaveLength(1);
    const attachmentId = detail.body.attachments[0].id as string;

    const download = await ana.agent.get(`/api/portal/attachments/${attachmentId}`).expect(200);
    expect(download.headers['content-type']).toContain('image/png');
    expect(download.headers['content-disposition']).toContain('sala.png');

    // Outro cliente não vê, não baixa e não decide
    await bruno.agent.get('/api/portal/quotes').expect(200, []);
    await bruno.agent.get(`/api/portal/quotes/${quoteId}`).expect(404);
    await bruno.agent.get(`/api/portal/attachments/${attachmentId}`).expect(404);
    await bruno.agent
      .post(`/api/portal/quotes/${quoteId}/decision`)
      .set('x-csrf-token', bruno.csrf)
      .send({ decision: 'APROVADO', acceptedTerms: true })
      .expect(404);

    // Sem proposta emitida, não há o que aprovar
    await ana.agent
      .post(`/api/portal/quotes/${quoteId}/decision`)
      .set('x-csrf-token', ana.csrf)
      .send({ decision: 'APROVADO', acceptedTerms: true })
      .expect(409);

    // Simula a proposta emitida pela equipe (as telas internas chegam nas próximas etapas)
    const config = await prisma.costConfiguration.create({
      data: {
        effectiveFrom: new Date(),
        taxRate: 0.1,
        paymentFeeRate: 0.02,
        commissionRate: 0.03,
        lossReserveRate: 0,
        overheadRate: 0.1,
        targetMargin: 0.3,
        minimumMargin: 0.2,
        createdById: 'teste',
        note: 'teste-portal',
      },
    });
    await prisma.quoteVersion.create({
      data: {
        quoteId,
        version: 1,
        state: 'EMITIDA',
        costConfigurationId: config.id,
        totalCost: 1000,
        targetMargin: 0.3,
        listPrice: 1980,
        finalPrice: 1980,
        grossProfit: 500,
        costSnapshot: { interno: true },
        commercialSnapshot: { servicesIncluded: ['Instalação'] },
        validUntil: new Date(Date.now() + 7 * 86_400_000),
        createdById: 'teste',
        issuedAt: new Date(),
        items: {
          create: {
            position: 1,
            categorySlug: 'box-banheiro',
            description: 'Box de correr',
            quantity: 1,
            widthMm: 1200,
            heightMm: 1900,
            specification: { display: ['Vidro incolor 8 mm'] },
            measureSource: 'TECNICA',
            unitPrice: 1980,
            totalPrice: 1980,
          },
        },
      },
    });
    await prisma.quote.update({ where: { id: quoteId }, data: { status: 'AGUARDANDO_APROVACAO' } });

    const proposal = await ana.agent.get(`/api/portal/quotes/${quoteId}`).expect(200);
    expect(proposal.body.total).toBe('1980.00');
    expect(proposal.body.canDecide).toBe(true);
    expect(proposal.body.servicesIncluded).toEqual(['Instalação']);
    // Nenhum dado interno chega ao cliente
    expect(JSON.stringify(proposal.body)).not.toMatch(/totalCost|grossProfit|costSnapshot|interno/);

    await ana.agent
      .post(`/api/portal/quotes/${quoteId}/decision`)
      .set('x-csrf-token', ana.csrf)
      .send({ decision: 'APROVADO' })
      .expect(400);
    await ana.agent
      .post(`/api/portal/quotes/${quoteId}/decision`)
      .set('x-csrf-token', ana.csrf)
      .send({ decision: 'APROVADO', acceptedTerms: true })
      .expect(200);
    await ana.agent
      .post(`/api/portal/quotes/${quoteId}/decision`)
      .set('x-csrf-token', ana.csrf)
      .send({ decision: 'RECUSADO', reason: 'mudei de ideia depois' })
      .expect(409);

    const approval = await prisma.quoteApproval.findFirstOrThrow({
      where: { quoteVersion: { quoteId } },
    });
    expect(approval.decision).toBe('APROVADO');
    expect(approval.termsSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(await prisma.project.count({ where: { quoteId } })).toBe(1);

    const projects = await ana.agent.get('/api/portal/projects').expect(200);
    expect(projects.body).toHaveLength(1);
  });

  it('atendimento e pedidos LGPD', async () => {
    const ana = await loggedAgent(ANA);
    await ana.agent
      .post('/api/portal/support-requests')
      .set('x-csrf-token', ana.csrf)
      .send({ subject: 'orcamento', message: 'Quero mudar a cor das ferragens.' })
      .expect(201);
    await ana.agent
      .post('/api/portal/support-requests')
      .set('x-csrf-token', ana.csrf)
      .send({ subject: 'orcamento', message: 'curta' })
      .expect(400);

    const first = await ana.agent
      .post('/api/portal/privacy-requests')
      .set('x-csrf-token', ana.csrf)
      .send({ kind: 'ACESSO' })
      .expect(201);
    expect(first.body.alreadyOpen).toBe(false);
    const second = await ana.agent
      .post('/api/portal/privacy-requests')
      .set('x-csrf-token', ana.csrf)
      .send({ kind: 'ACESSO' })
      .expect(201);
    expect(second.body.alreadyOpen).toBe(true);
  });
});
