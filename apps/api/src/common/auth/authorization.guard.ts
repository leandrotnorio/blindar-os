import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Permission } from '@blindar/contracts';
import { AUTHENTICATED_KEY, IS_PUBLIC_KEY, PERMISSIONS_KEY } from './auth.decorators';
import type { RequestWithUser } from './authenticated-user';

/**
 * Guard global de autorização. Regra: tudo é negado por padrão.
 *
 * - Rota com @Public() → liberada.
 * - Rota com @Authenticated() → qualquer usuário autenticado (401 se não houver).
 * - Rota sem @Public() e sem @RequirePermissions() → 403. Esquecer a política
 *   de acesso nunca deixa uma rota aberta.
 * - Rota com @RequirePermissions() → exige usuário autenticado (401) com todas
 *   as permissões pedidas (403).
 */
@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];

    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets);
    if (isPublic === true) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<RequestWithUser>();

    const anyAuthenticated = this.reflector.getAllAndOverride<boolean | undefined>(
      AUTHENTICATED_KEY,
      targets,
    );
    if (anyAuthenticated === true) {
      if (!user) {
        throw new UnauthorizedException();
      }
      return true;
    }

    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(
      PERMISSIONS_KEY,
      targets,
    );
    if (!required || required.length === 0) {
      throw new ForbiddenException('Rota sem política de acesso definida.');
    }

    if (!user) {
      throw new UnauthorizedException();
    }

    const granted = new Set(user.permissions);
    if (!required.every((permission) => granted.has(permission))) {
      throw new ForbiddenException();
    }

    return true;
  }
}
