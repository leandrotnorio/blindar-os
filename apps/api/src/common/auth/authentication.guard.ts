import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AUTH_COOKIES } from '@blindar/contracts';
import { AuthUserLoader } from '../../modules/auth/auth-user.loader';
import { SessionService } from '../../modules/auth/session.service';
import { TokenService } from '../../modules/auth/token.service';
import type { RequestWithUser } from './authenticated-user';

/**
 * Identifica quem está chamando, a partir do cookie de acesso. Não bloqueia
 * nada: só preenche request.user quando o token, a sessão e o usuário são
 * válidos. Quem decide se a rota exige login é o AuthorizationGuard.
 *
 * A cada requisição a sessão e os perfis são relidos do banco, então logout,
 * troca de senha ou desativação têm efeito imediato.
 */
@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    private readonly sessions: SessionService,
    private readonly users: AuthUserLoader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = request.cookies?.[AUTH_COOKIES.ACCESS];
    if (typeof token !== 'string' || token.length === 0) {
      return true;
    }

    const payload = await this.tokens.verifyAccess(token);
    if (!payload || !(await this.sessions.isActive(payload.sid, payload.sub))) {
      return true;
    }

    const user = await this.users.load(payload.sub);
    if (!user || user.status !== 'ATIVO') {
      return true;
    }

    request.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roles,
      permissions: user.permissions,
      customerId: user.customerId ?? undefined,
      sessionId: payload.sid,
    };
    return true;
  }
}
