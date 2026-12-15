/**
 * Painel contra um PostgreSQL real: a solicitação enviada pelo cliente chega à
 * equipe, a equipe muda o estado e o cliente vê o pedido de informação. As
 * duas áreas ficam separadas: cliente não entra no painel e equipe não entra
 * no portal, mesmo com um vínculo errado de permissão no banco.
 */
import 'reflect-metadata';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as argon2 from 'argon2';
import { ALL_PERMISSIONS, PERMISSIONS, ROLE_PERMISSIONS } from '@blindar/contracts';
import { PrismaClient, type RoleCode } from '@blindar/db';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { MAILER, type Mailer, type MailMessage } from '../src/modules/mail/mailer';
import { testEnv } from './test-env';

class InMemoryMailer implements Mailer {
  readonly messages: MailMessage[] = [];
  async send(message: MailMessage): Promise<void> {
    this.messages.push(message);
  }
  lastCodeFor(to: string): string {
    const message = [...this.messages]
      .reverse()
      .find((m) => m.to === to && m.subject.includes('código'));
    const match = message?.subject.match(/^(\d{6})/);
    if (!match?.[1]) {
      throw new Error(`Nenhum código enviado para ${to}`);
    }
    return match[1];
  }
}

const DOMAIN = '@painel.teste.blindar.local';
const CARLA = `carla${DOMAIN}`;
const ADMIN = `admin${DOMAIN}`;
const TECNICO = `tecnico${DOMAIN}`;
const PASSWORD = 'uma frase longa e segura 2026';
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
  items: [{ quantity: 1, width: 120, height: 190, description: 'Banheiro da suíte' }],
  address: {
    cep: '01310-100',
    street: 'Rua de Teste',
    number: '200',
    district: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  planning: { timeline: '30-dias', budgetRange: '2-5k' },
  visit: { days: ['ter'], periods: ['tarde'], contactPreference: 'telefone' },
};

describe('Painel: solicitações (E2E com banco)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  const mailer = new InMemoryMailer();

  async function cleanup() {
    const customers = { customer: { email: { endsWith: DOMAIN } } };
    await prisma.quoteStatusHistory.deleteMany({ where: { quote: customers } });
    await prisma.attachment.deleteMany({ where: customers });
    await prisma.quote.deleteMany({ where: customers });
    await prisma.quoteRequest.deleteMany({ where: customers });
    await prisma.customer.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  }

  async function ensureRole(code: RoleCode, permissions: readonly string[]) {
    const role = await prisma.role.upsert({
      where: { code },
      update: {},
      create: { code, name: code },
    });
    for (const permissionCode of permissions) {
      const permission = await prisma.permission.upsert({
        where: { code: permissionCode },
        update: {},
        create: { code: permissionCode },
      });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
    return role;
  }

  async function createUser(email: string, name: string, roleId: string, customer: boolean) {
    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }),
        status: 'ATIVO',
        emailVerifiedAt: new Date(),
        roles: { create: { roleId } },
        ...(customer ? { customer: { create: { name, email } } } : {}),
      },
    });
  }

  async function login(email: string, staff: boolean) {
    const agent = request.agent(app.getHttpServer());
    const csrf = (await agent.get('/api/auth/csrf').expect(200)).body.csrfToken as string;
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email, password: PASSWORD })
      .expect(200);
    if (staff) {
      await agent
        .post('/api/auth/mfa/verify')
        .set('x-csrf-token', csrf)
        .send({ code: mailer.lastCodeFor(email) })
        .expect(200);
    }
    return { agent, csrf };
  }

  beforeAll(async () => {
    const env = testEnv({ STORAGE_DIR: mkdtempSync(join(tmpdir(), 'blindar-painel-')) });
    prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
    await cleanup();

    const cliente = await ensureRole('CLIENTE', ROLE_PERMISSIONS.CLIENTE);
    // Simula um banco com o vínculo antigo (ADMIN com todas as permissões,
    // inclusive a do portal): a API precisa barrar mesmo assim
    const admin = await ensureRole('ADMIN', ALL_PERMISSIONS);
    const tecnico = await ensureRole('TECNICO', ROLE_PERMISSIONS.TECNICO);
    await createUser(CARLA, 'Carla Teste', cliente.id, true);
    await createUser(ADMIN, 'Admin Painel', admin.id, false);
    await createUser(TECNICO, 'Técnico Painel', tecnico.id, false);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule.forRoot(env)] })
      .overrideProvider(MAILER)
      .useValue(mailer)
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

  it('a solicitação do cliente chega ao painel e volta com o pedido de informação', async () => {
    const carla = await login(CARLA, false);
    const created = await carla.agent
      .post('/api/portal/quote-requests')
      .set('x-csrf-token', carla.csrf)
      .field('data', JSON.stringify(pedido))
      .attach('files', PNG, 'banheiro.png')
      .expect(201);
    const quoteId = created.body.id as string;
    const number = created.body.number as string;

    // Cliente não acessa nenhuma rota do painel
    await carla.agent.get('/api/admin/quote-requests').expect(403);
    await carla.agent.get(`/api/admin/quote-requests/${quoteId}`).expect(403);
    await carla.agent
      .patch(`/api/admin/quote-requests/${quoteId}/status`)
      .set('x-csrf-token', carla.csrf)
      .send({ from: 'SOLICITACAO_RECEBIDA', to: 'CANCELADO', note: 'tentativa do cliente' })
      .expect(403);

    const admin = await login(ADMIN, true);
    // Equipe não acessa o portal, mesmo com o vínculo errado no banco
    await admin.agent.get('/api/portal/quotes').expect(403);
    await admin.agent.get('/api/portal/profile').expect(403);

    const inbox = await admin.agent
      .get('/api/admin/quote-requests')
      .query({ filter: 'novas', q: number })
      .expect(200);
    expect(inbox.body.total).toBe(1);
    expect(inbox.body.items[0]).toMatchObject({
      id: quoteId,
      number,
      status: 'SOLICITACAO_RECEBIDA',
      customerName: 'Carla Teste',
      city: 'São Paulo / SP',
      attachmentCount: 1,
    });

    const summary = await admin.agent.get('/api/admin/quote-requests/summary').expect(200);
    expect(summary.body.filters.novas).toBeGreaterThanOrEqual(1);

    const detail = await admin.agent.get(`/api/admin/quote-requests/${quoteId}`).expect(200);
    expect(detail.body.customer).toMatchObject({ name: 'Carla Teste', email: CARLA });
    expect(detail.body.items[0]).toEqual({
      quantity: 1,
      description: 'Banheiro da suíte',
      measures: '120 × 190 cm',
    });
    expect(detail.body.planning).toContainEqual({
      label: 'Prazo desejado',
      value: 'Em até 30 dias',
    });
    expect(detail.body.visit).toContainEqual({ label: 'Prefere contato por', value: 'Ligação' });
    expect(detail.body.history).toHaveLength(1);
    expect(detail.body.history[0].by).toBe('Cliente');
    expect(detail.body.nextStatuses.map((next: { status: string }) => next.status)).toContain(
      'AGUARDANDO_INFORMACOES',
    );

    const attachmentId = detail.body.attachments[0].id as string;
    const file = await admin.agent
      .get(`/api/admin/quote-requests/${quoteId}/attachments/${attachmentId}`)
      .expect(200);
    expect(file.headers['content-type']).toContain('image/png');

    // Técnico vê, mas não muda o estado (sem quoteRequest.manage)
    const tecnico = await login(TECNICO, true);
    await tecnico.agent.get(`/api/admin/quote-requests/${quoteId}`).expect(200);
    await tecnico.agent
      .patch(`/api/admin/quote-requests/${quoteId}/status`)
      .set('x-csrf-token', tecnico.csrf)
      .send({ from: 'SOLICITACAO_RECEBIDA', to: 'EM_ANALISE_TECNICA' })
      .expect(403);

    const status = (body: Record<string, string>) =>
      admin.agent
        .patch(`/api/admin/quote-requests/${quoteId}/status`)
        .set('x-csrf-token', admin.csrf)
        .send(body);

    // Pular etapas não é permitido; pedir informação exige a mensagem
    await status({ from: 'SOLICITACAO_RECEBIDA', to: 'APROVADO' }).expect(400);
    await status({ from: 'SOLICITACAO_RECEBIDA', to: 'AGUARDANDO_INFORMACOES' }).expect(400);

    const question = 'Qual a altura do teto do banheiro, do piso até o forro?';
    await status({
      from: 'SOLICITACAO_RECEBIDA',
      to: 'AGUARDANDO_INFORMACOES',
      note: question,
    }).expect(200);
    // A mesma mudança feita de novo (tela desatualizada) não sobrescreve
    await status({ from: 'SOLICITACAO_RECEBIDA', to: 'EM_ANALISE_TECNICA' }).expect(409);

    const email = mailer.messages.find(
      (m) => m.to === CARLA && m.subject.includes(number) && m.text.includes(question),
    );
    expect(email).toBeDefined();

    const seen = await carla.agent.get(`/api/portal/quotes/${quoteId}`).expect(200);
    expect(seen.body.status).toBe('PRECISA_INFORMACOES');
    expect(seen.body.pendingQuestion).toBe(question);

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'admin.solicitacao.status', entityId: quoteId },
    });
    expect(audit).not.toBeNull();
  });

  it('a conta da equipe não carrega permissão do portal', async () => {
    const admin = await login(ADMIN, true);
    // Permissão do portal no banco não vale para conta da equipe
    const me = await admin.agent.get('/api/auth/me').expect(200);
    expect(JSON.stringify(me.body)).not.toContain(PERMISSIONS.PORTAL_ACCESS);
  });
});
