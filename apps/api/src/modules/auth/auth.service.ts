import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { INTERNAL_ROLES, type LoginNextStep, type MeResponse, type Role } from '@blindar/contracts';
import { generateToken, sha256 } from '../../common/crypto/secure-token';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../mail/mail.service';
import {
  EMAIL_VERIFICATION_TTL_HOURS,
  LOCKOUT_MINUTES,
  MAX_FAILED_LOGINS,
  PASSWORD_RESET_TTL_MINUTES,
  PRIVACY_POLICY_VERSION,
} from './auth.constants';
import { AuthUserLoader } from './auth-user.loader';
import type { LoginDto, RegisterDto } from './auth.dto';
import { MfaService } from './mfa.service';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

/** Mensagem única para qualquer falha de login: não revela se o e-mail existe. */
const INVALID_LOGIN = 'E-mail ou senha incorretos, ou acesso temporariamente bloqueado.';

export interface IssuedSession {
  access: string;
  refresh: string;
  redirectTo: string;
}

export type LoginResult =
  | { step: Extract<LoginNextStep, { next: 'DONE' }>; session: IssuedSession }
  | { step: Extract<LoginNextStep, { next: 'MFA' | 'MFA_SETUP' }>; mfaPending: string };

const isInternal = (roles: Role[]) => roles.some((role) => INTERNAL_ROLES.includes(role));
const homeFor = (roles: Role[]) => (isInternal(roles) ? '/admin' : '/portal');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly sessions: SessionService,
    private readonly mfa: MfaService,
    private readonly users: AuthUserLoader,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  // ── Cadastro e confirmação de e-mail ──────────────────────────────────────

  async register(dto: RegisterDto, client: ClientInfo): Promise<void> {
    const problem = this.passwords.validate(dto.password, dto.email);
    if (problem) {
      throw new BadRequestException(problem);
    }

    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      // A resposta é a mesma de um cadastro novo; o dono do e-mail recebe um aviso.
      await this.mail.sendAccountAlreadyExists(existing.email, existing.name);
      await this.audit.record({
        action: 'auth.cadastro.email_existente',
        actorId: existing.id,
        client,
      });
      return;
    }

    const role = await this.prisma.role.findUniqueOrThrow({ where: { code: 'CLIENTE' } });
    const token = generateToken();
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        phone: dto.phone,
        passwordHash: await this.passwords.hash(dto.password),
        privacyPolicyVersion: PRIVACY_POLICY_VERSION,
        privacyAcceptedAt: new Date(),
        roles: { create: { roleId: role.id } },
        authTokens: {
          create: {
            purpose: 'VERIFICACAO_EMAIL',
            tokenHash: sha256(token),
            expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_HOURS * 3_600_000),
          },
        },
      },
    });

    await this.mail.sendEmailVerification(user.email, user.name, token);
    await this.audit.record({
      action: 'auth.cadastro',
      actorId: user.id,
      entity: 'User',
      entityId: user.id,
      client,
    });
  }

  async verifyEmail(token: string, client: ClientInfo): Promise<void> {
    const record = await this.findValidToken(token, 'VERIFICACAO_EMAIL');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: record.userId } });

    await this.prisma.$transaction(async (tx) => {
      const used = await tx.authToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (used.count !== 1) {
        throw new BadRequestException('Link inválido ou expirado.');
      }
      await tx.user.update({
        where: { id: user.id },
        data: {
          emailVerifiedAt: new Date(),
          ...(user.status === 'PENDENTE' ? { status: 'ATIVO' as const } : {}),
        },
      });

      // Liga a conta a um cadastro de cliente já existente com o mesmo e-mail, ou cria um novo
      const customer = await tx.customer.findFirst({
        where: { email: user.email, userId: null },
        orderBy: { createdAt: 'asc' },
      });
      if (customer) {
        await tx.customer.update({ where: { id: customer.id }, data: { userId: user.id } });
      } else {
        const alreadyLinked = await tx.customer.findUnique({ where: { userId: user.id } });
        if (!alreadyLinked) {
          await tx.customer.create({
            data: { name: user.name, email: user.email, phone: user.phone, userId: user.id },
          });
        }
      }
    });

    await this.audit.record({
      action: 'auth.email_confirmado',
      actorId: user.id,
      entity: 'User',
      entityId: user.id,
      client,
    });
  }

  // ── Login ─────────────────────────────────────────────────────────────────

  async login(dto: LoginDto, client: ClientInfo): Promise<LoginResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user) {
      await this.passwords.verifyDummy(dto.password);
      await this.audit.record({
        action: 'auth.login.falha',
        client,
        metadata: { motivo: 'email_desconhecido' },
      });
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.passwords.verifyDummy(dto.password);
      await this.audit.record({ action: 'auth.login.bloqueado', actorId: user.id, client });
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    const valid = await this.passwords.verify(user.passwordHash, dto.password);
    if (!valid) {
      const failures = user.failedLoginCount + 1;
      const lock = failures >= MAX_FAILED_LOGINS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: lock
          ? { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60_000) }
          : { failedLoginCount: failures },
      });
      await this.audit.record({
        action: lock ? 'auth.login.conta_bloqueada' : 'auth.login.falha',
        actorId: user.id,
        client,
        metadata: { motivo: 'senha_incorreta', tentativas: failures },
      });
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    // A partir daqui a senha está correta: é seguro dar mensagens específicas
    if (user.status === 'PENDENTE') {
      throw new ForbiddenException('Confirme seu e-mail pelo link que enviamos antes de entrar.');
    }
    if (user.status !== 'ATIVO') {
      await this.audit.record({ action: 'auth.login.conta_inativa', actorId: user.id, client });
      throw new ForbiddenException('Acesso desativado. Fale com a Blindar Vidros.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        ...(this.passwords.needsRehash(user.passwordHash)
          ? { passwordHash: await this.passwords.hash(dto.password) }
          : {}),
      },
    });

    const loaded = await this.users.load(user.id);
    const roles = loaded?.roles ?? [];

    if (isInternal(roles)) {
      const enabled = await this.mfa.isEnabled(user.id);
      const purpose = enabled ? 'mfa' : 'mfa-setup';
      await this.audit.record({
        action: 'auth.login.senha_ok_aguardando_mfa',
        actorId: user.id,
        client,
      });
      return {
        step: { next: enabled ? 'MFA' : 'MFA_SETUP' },
        mfaPending: await this.tokens.signMfaPending({ sub: user.id, purpose }),
      };
    }

    return {
      step: { next: 'DONE', redirectTo: homeFor(roles) },
      session: await this.openSession(user.id, roles, client, false),
    };
  }

  // ── MFA ───────────────────────────────────────────────────────────────────

  async startMfaSetup(pendingToken: string | undefined) {
    const userId = await this.requirePending(pendingToken, 'mfa-setup');
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });
    return this.mfa.startSetup(userId, user.email);
  }

  async confirmMfaSetup(
    pendingToken: string | undefined,
    code: string,
    client: ClientInfo,
  ): Promise<IssuedSession> {
    const userId = await this.requirePending(pendingToken, 'mfa-setup');
    if (!(await this.mfa.verify(userId, code, { activating: true }))) {
      await this.audit.record({ action: 'auth.mfa.ativacao_falha', actorId: userId, client });
      throw new UnauthorizedException('Código incorreto. Confira o aplicativo e tente de novo.');
    }
    await this.audit.record({
      action: 'auth.mfa.ativado',
      actorId: userId,
      entity: 'User',
      entityId: userId,
      client,
    });
    return this.finishMfaLogin(userId, client);
  }

  async verifyMfa(
    pendingToken: string | undefined,
    code: string,
    client: ClientInfo,
  ): Promise<IssuedSession> {
    const userId = await this.requirePending(pendingToken, 'mfa');
    if (!(await this.mfa.verify(userId, code))) {
      await this.audit.record({ action: 'auth.mfa.falha', actorId: userId, client });
      throw new UnauthorizedException('Código incorreto ou já usado. Aguarde o próximo código.');
    }
    return this.finishMfaLogin(userId, client);
  }

  private async finishMfaLogin(userId: string, client: ClientInfo): Promise<IssuedSession> {
    const loaded = await this.users.load(userId);
    if (!loaded || loaded.status !== 'ATIVO') {
      throw new ForbiddenException('Acesso desativado. Fale com a administração.');
    }
    return this.openSession(userId, loaded.roles, client, true);
  }

  private async requirePending(
    token: string | undefined,
    purpose: 'mfa' | 'mfa-setup',
  ): Promise<string> {
    const userId = token ? await this.tokens.verifyMfaPending(token, purpose) : null;
    if (!userId) {
      throw new UnauthorizedException('A etapa de verificação expirou. Entre novamente.');
    }
    return userId;
  }

  // ── Sessão ────────────────────────────────────────────────────────────────

  private async openSession(
    userId: string,
    roles: Role[],
    client: ClientInfo,
    mfaVerified: boolean,
  ): Promise<IssuedSession> {
    const { sessionId, refreshToken } = await this.sessions.create(userId, client, { mfaVerified });
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
    await this.audit.record({
      action: 'auth.login.sucesso',
      actorId: userId,
      entity: 'Session',
      entityId: sessionId,
      client,
    });
    return {
      access: await this.tokens.signAccess({ sub: userId, sid: sessionId, roles }),
      refresh: refreshToken,
      redirectTo: homeFor(roles),
    };
  }

  async refresh(
    refreshToken: string | undefined,
    client: ClientInfo,
  ): Promise<{ access: string; refresh: string }> {
    if (!refreshToken) {
      throw new UnauthorizedException();
    }
    const rotated = await this.sessions.rotate(refreshToken, client);
    const user = await this.users.load(rotated.userId);
    if (!user || user.status !== 'ATIVO') {
      await this.sessions.revoke(rotated.sessionId, 'usuário inativo');
      throw new UnauthorizedException();
    }
    return {
      access: await this.tokens.signAccess({
        sub: user.id,
        sid: rotated.sessionId,
        roles: user.roles,
      }),
      refresh: rotated.refreshToken,
    };
  }

  async logout(
    refreshToken: string | undefined,
    sessionId: string | undefined,
    actorId: string | undefined,
    client: ClientInfo,
  ): Promise<void> {
    const id =
      sessionId ??
      (refreshToken ? await this.sessions.findSessionIdByRefreshToken(refreshToken) : null);
    if (id) {
      await this.sessions.revoke(id, 'logout');
      await this.audit.record({
        action: 'auth.logout',
        actorId,
        entity: 'Session',
        entityId: id,
        client,
      });
    }
  }

  async logoutAll(userId: string, client: ClientInfo): Promise<void> {
    await this.sessions.revokeAllForUser(userId, 'logout de todos os dispositivos');
    await this.audit.record({
      action: 'auth.logout_todos',
      actorId: userId,
      entity: 'User',
      entityId: userId,
      client,
    });
  }

  // ── Recuperação de senha ──────────────────────────────────────────────────

  async requestPasswordReset(email: string, client: ClientInfo): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status === 'DESATIVADO' || user.status === 'BLOQUEADO') {
      await this.audit.record({ action: 'auth.senha.pedido_ignorado', client });
      return;
    }
    const token = generateToken();
    await this.prisma.$transaction([
      // Só o link mais recente vale
      this.prisma.authToken.updateMany({
        where: { userId: user.id, purpose: 'REDEFINICAO_SENHA', usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.authToken.create({
        data: {
          userId: user.id,
          purpose: 'REDEFINICAO_SENHA',
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60_000),
        },
      }),
    ]);
    await this.mail.sendPasswordReset(user.email, user.name, token);
    await this.audit.record({ action: 'auth.senha.pedido', actorId: user.id, client });
  }

  async resetPassword(token: string, password: string, client: ClientInfo): Promise<void> {
    const record = await this.findValidToken(token, 'REDEFINICAO_SENHA');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: record.userId } });

    const problem = this.passwords.validate(password, user.email);
    if (problem) {
      throw new BadRequestException(problem);
    }
    const passwordHash = await this.passwords.hash(password);

    await this.prisma.$transaction(async (tx) => {
      const used = await tx.authToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (used.count !== 1) {
        throw new BadRequestException('Link inválido ou expirado.');
      }
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          passwordChangedAt: new Date(),
          failedLoginCount: 0,
          lockedUntil: null,
          // Quem recebeu o link no e-mail comprovou que o e-mail é dele
          ...(user.status === 'PENDENTE'
            ? { status: 'ATIVO' as const, emailVerifiedAt: new Date() }
            : {}),
        },
      });
    });

    await this.sessions.revokeAllForUser(user.id, 'senha redefinida');
    await this.mail.sendPasswordChanged(user.email, user.name);
    await this.audit.record({
      action: 'auth.senha.redefinida',
      actorId: user.id,
      entity: 'User',
      entityId: user.id,
      client,
    });
  }

  // ── Consulta ──────────────────────────────────────────────────────────────

  async me(userId: string): Promise<MeResponse> {
    const user = await this.users.load(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roles,
      permissions: user.permissions,
      customerId: user.customerId,
    };
  }

  private async findValidToken(token: string, purpose: 'VERIFICACAO_EMAIL' | 'REDEFINICAO_SENHA') {
    const record = await this.prisma.authToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!record || record.purpose !== purpose || record.usedAt || record.expiresAt <= new Date()) {
      throw new BadRequestException('Link inválido ou expirado. Peça um novo.');
    }
    return record;
  }
}
