/**
 * Fluxo completo de autenticação contra um PostgreSQL real.
 * Precisa do banco com o schema aplicado (pnpm --filter @blindar/db db:push).
 */
import 'reflect-metadata';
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
  lastTokenFor(to: string): string {
    const message = [...this.messages]
      .reverse()
      .find((m) => m.to === to && m.text.includes('token='));
    const match = message?.text.match(/token=([A-Za-z0-9_-]+)/);
    if (!match?.[1]) {
      throw new Error(`Nenhum link com token enviado para ${to}`);
    }
    return match[1];
  }
}

const DOMAIN = '@teste.blindar.local';
const CLIENT_EMAIL = `cliente${DOMAIN}`;
const ADMIN_EMAIL = `admin${DOMAIN}`;
const PASSWORD = 'uma frase longa e segura 2026';

function cookieValue(res: request.Response, name: string): string | undefined {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  const line = raw?.find((c) => c.startsWith(`${name}=`));
  return line?.split(';')[0]?.slice(name.length + 1);
}

describe('Autenticação (E2E com banco)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaClient;
  const mailer = new InMemoryMailer();

  async function cleanup() {
    await prisma.customer.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  }

  async function ensureRole(code: 'CLIENTE' | 'ADMIN', permissions: string[]) {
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

  async function csrfAgent() {
    const agent = request.agent(app.getHttpServer());
    const res = await agent.get('/api/auth/csrf').expect(200);
    return { agent, csrf: res.body.csrfToken as string };
  }

  beforeAll(async () => {
    const env = testEnv();
    prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
    await cleanup();
    await ensureRole('CLIENTE', [PERMISSIONS.PORTAL_ACCESS]);
    const adminRole = await ensureRole('ADMIN', [PERMISSIONS.USER_MANAGE]);
    await prisma.user.create({
      data: {
        email: ADMIN_EMAIL,
        name: 'Admin de teste',
        passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }),
        status: 'ATIVO',
        emailVerifiedAt: new Date(),
        roles: { create: { roleId: adminRole.id } },
      },
    });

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

  it('recusa envio de formulário sem token CSRF', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: CLIENT_EMAIL, password: PASSWORD })
      .expect(403);
  });

  it('cliente: cadastro → confirmação → login → sessão → logout', async () => {
    const { agent, csrf } = await csrfAgent();

    await agent
      .post('/api/auth/register')
      .set('x-csrf-token', csrf)
      .send({
        name: 'Cliente de Teste',
        email: CLIENT_EMAIL,
        phone: '(11) 91234-5678',
        password: PASSWORD,
        acceptPrivacy: true,
      })
      .expect(202);

    // Cadastro repetido responde igual e não cria outra conta
    await agent
      .post('/api/auth/register')
      .set('x-csrf-token', csrf)
      .send({
        name: 'Outra Pessoa',
        email: CLIENT_EMAIL,
        phone: '(11) 91234-5678',
        password: PASSWORD,
        acceptPrivacy: true,
      })
      .expect(202);
    expect(await prisma.user.count({ where: { email: CLIENT_EMAIL } })).toBe(1);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: CLIENT_EMAIL } });
    expect(stored.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(stored.passwordHash).not.toContain(PASSWORD);

    // Antes de confirmar o e-mail, o login é recusado
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: CLIENT_EMAIL, password: PASSWORD })
      .expect(403);

    const token = mailer.lastTokenFor(CLIENT_EMAIL);
    await agent
      .post('/api/auth/verify-email')
      .set('x-csrf-token', csrf)
      .send({ token })
      .expect(200);
    // O link é de uso único
    await agent
      .post('/api/auth/verify-email')
      .set('x-csrf-token', csrf)
      .send({ token })
      .expect(400);

    const login = await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: CLIENT_EMAIL, password: PASSWORD })
      .expect(200);
    expect(login.body).toEqual({ next: 'DONE', redirectTo: '/portal' });
    expect(cookieValue(login, 'bo_at')).toBeDefined();
    const firstRefresh = cookieValue(login, 'bo_rt');
    expect(firstRefresh).toBeDefined();

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.email).toBe(CLIENT_EMAIL);
    expect(me.body.roles).toEqual(['CLIENTE']);
    expect(me.body.customerId).toEqual(expect.any(String));

    // O cliente acessa o portal e não acessa rotas internas
    const profile = await agent.get('/api/portal/profile').expect(200);
    expect(profile.body.name).toBe('Cliente de Teste');
    await agent.get('/api/portal/quotes').expect(200, []);

    // Refresh troca o token; reusar o antigo logo em seguida é tratado como concorrência
    await agent.post('/api/auth/refresh').expect(204);
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', `bo_rt=${firstRefresh}`)
      .expect(409);

    // Fora da janela de tolerância, reusar token antigo = roubo: a sessão inteira cai
    await prisma.refreshToken.updateMany({
      where: { usedAt: { not: null }, session: { user: { email: CLIENT_EMAIL } } },
      data: { usedAt: new Date(Date.now() - 60_000) },
    });
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', `bo_rt=${firstRefresh}`)
      .expect(401);
    await agent.get('/api/auth/me').expect(401);
  });

  it('bloqueia a conta após tentativas seguidas com senha errada', async () => {
    await prisma.user.update({ where: { email: CLIENT_EMAIL }, data: { failedLoginCount: 4 } });
    const { agent, csrf } = await csrfAgent();
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: CLIENT_EMAIL, password: 'senha errada qualquer' })
      .expect(401);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: CLIENT_EMAIL } });
    expect(user.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('recuperação de senha encerra as sessões e libera a conta', async () => {
    const { agent, csrf } = await csrfAgent();
    await agent
      .post('/api/auth/password-reset')
      .set('x-csrf-token', csrf)
      .send({ email: CLIENT_EMAIL })
      .expect(202);
    // E-mail inexistente recebe a mesma resposta
    await agent
      .post('/api/auth/password-reset')
      .set('x-csrf-token', csrf)
      .send({ email: `ninguem${DOMAIN}` })
      .expect(202);

    const token = mailer.lastTokenFor(CLIENT_EMAIL);
    await agent
      .post('/api/auth/password-reset/confirm')
      .set('x-csrf-token', csrf)
      .send({ token, password: 'curta' })
      .expect(400);
    await agent
      .post('/api/auth/password-reset/confirm')
      .set('x-csrf-token', csrf)
      .send({ token, password: 'nova frase longa e segura 2027' })
      .expect(200);

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: CLIENT_EMAIL },
      include: { sessions: true },
    });
    expect(user.lockedUntil).toBeNull();
    expect(user.sessions.every((session) => session.revokedAt !== null)).toBe(true);
  });

  it('equipe: senha → código por e-mail → painel', async () => {
    const { agent, csrf } = await csrfAgent();
    const login = await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: ADMIN_EMAIL, password: PASSWORD })
      .expect(200);
    expect(login.body).toEqual({ next: 'MFA' });
    // Sem o código, ainda não há sessão
    expect(cookieValue(login, 'bo_at')).toBeUndefined();
    await agent.get('/api/auth/me').expect(401);

    const code = mailer.lastCodeFor(ADMIN_EMAIL);
    const challenge = await prisma.mfaChallenge.findFirstOrThrow({
      where: { user: { email: ADMIN_EMAIL }, usedAt: null },
    });
    // O código não é gravado no banco, só o HMAC
    expect(challenge.codeHash).not.toContain(code);

    const wrong = code === '000000' ? '111111' : '000000';
    await agent
      .post('/api/auth/mfa/verify')
      .set('x-csrf-token', csrf)
      .send({ code: wrong })
      .expect(401);

    const confirmed = await agent
      .post('/api/auth/mfa/verify')
      .set('x-csrf-token', csrf)
      .send({ code })
      .expect(200);
    expect(confirmed.body).toEqual({ next: 'DONE', redirectTo: '/admin' });

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.roles).toEqual(['ADMIN']);
    // Administrador sem a permissão de portal não acessa o portal do cliente
    await agent.get('/api/portal/profile').expect(403);

    await agent.post('/api/auth/logout').set('x-csrf-token', csrf).expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('o código da equipe vale uma vez só e cai após 5 erros', async () => {
    const { agent, csrf } = await csrfAgent();
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: ADMIN_EMAIL, password: PASSWORD })
      .expect(200);
    const code = mailer.lastCodeFor(ADMIN_EMAIL);
    const wrong = code === '000000' ? '111111' : '000000';

    // Simula 4 erros anteriores; o 5º bloqueia o código
    await prisma.mfaChallenge.updateMany({
      where: { user: { email: ADMIN_EMAIL }, usedAt: null },
      data: { attempts: 4 },
    });
    await agent
      .post('/api/auth/mfa/verify')
      .set('x-csrf-token', csrf)
      .send({ code: wrong })
      .expect(401);
    // Nem o código certo vale mais
    await agent.post('/api/auth/mfa/verify').set('x-csrf-token', csrf).send({ code }).expect(401);
  });
});
