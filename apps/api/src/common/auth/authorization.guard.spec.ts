import 'reflect-metadata';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS, ROLES } from '@blindar/contracts';
import { IS_PUBLIC_KEY, PERMISSIONS_KEY } from './auth.decorators';
import { AuthorizationGuard } from './authorization.guard';
import type { AuthenticatedUser } from './authenticated-user';

function contextWith(
  metadata: Record<string, unknown>,
  user?: AuthenticatedUser,
): ExecutionContext {
  const handler = () => undefined;
  for (const [key, value] of Object.entries(metadata)) {
    Reflect.defineMetadata(key, value, handler);
  }
  class FakeController {}
  return {
    getHandler: () => handler,
    getClass: () => FakeController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

const orcamentista: AuthenticatedUser = {
  id: 'u-1',
  name: 'Orçamentista de teste',
  email: 'orcamentista@exemplo.com',
  roles: [ROLES.ORCAMENTISTA],
  permissions: [PERMISSIONS.QUOTE_READ, PERMISSIONS.QUOTE_COST_READ],
};

describe('AuthorizationGuard', () => {
  const guard = new AuthorizationGuard(new Reflector());

  it('libera rota pública sem usuário', () => {
    expect(guard.canActivate(contextWith({ [IS_PUBLIC_KEY]: true }))).toBe(true);
  });

  it('nega rota sem política de acesso, mesmo com usuário autenticado', () => {
    expect(() => guard.canActivate(contextWith({}, orcamentista))).toThrow(ForbiddenException);
  });

  it('exige autenticação em rota protegida', () => {
    const ctx = contextWith({ [PERMISSIONS_KEY]: [PERMISSIONS.QUOTE_READ] });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('libera quando o usuário tem todas as permissões exigidas', () => {
    const ctx = contextWith(
      { [PERMISSIONS_KEY]: [PERMISSIONS.QUOTE_READ, PERMISSIONS.QUOTE_COST_READ] },
      orcamentista,
    );
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('nega quando falta uma das permissões exigidas', () => {
    const ctx = contextWith(
      { [PERMISSIONS_KEY]: [PERMISSIONS.QUOTE_READ, PERMISSIONS.COST_CONFIG_MANAGE] },
      orcamentista,
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
