import {
  createParamDecorator,
  SetMetadata,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import type { Permission } from '@blindar/contracts';
import type { AuthenticatedUser, RequestWithUser } from './authenticated-user';

export const IS_PUBLIC_KEY = 'auth:isPublic';
export const PERMISSIONS_KEY = 'auth:permissions';
export const SKIP_CSRF_KEY = 'auth:skipCsrf';
export const AUTHENTICATED_KEY = 'auth:authenticated';

/** Libera a rota sem autenticação. Use só onde for inevitável (saúde, login, cadastro). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Exige apenas estar autenticado, qualquer perfil (ex.: sair, consultar a própria sessão). */
export const Authenticated = () => SetMetadata(AUTHENTICATED_KEY, true);

/** Exige que o usuário autenticado tenha TODAS as permissões listadas. */
export const RequirePermissions = (...permissions: [Permission, ...Permission[]]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Dispensa a checagem CSRF. Use só em rotas que não alteram dados do usuário
 * de forma aproveitável por terceiros (ex.: troca de refresh token).
 */
export const SkipCsrf = () => SetMetadata(SKIP_CSRF_KEY, true);

/** Usuário autenticado da requisição. A rota precisa exigir permissão. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthenticatedUser => {
    const { user } = context.switchToHttp().getRequest<RequestWithUser>();
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  },
);
