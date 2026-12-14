import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_COOKIES, CSRF_HEADER } from '@blindar/contracts';
import { safeEqual } from '../crypto/secure-token';
import { SKIP_CSRF_KEY } from './auth.decorators';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Proteção CSRF por "double submit": toda requisição que altera dados precisa
 * enviar no cabeçalho o mesmo valor do cookie csrf_token. Outro site não
 * consegue ler esse cookie, então não consegue montar o cabeçalho.
 * Funciona junto com os cookies SameSite=Strict.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      method: string;
      headers: Record<string, string | string[] | undefined>;
      cookies?: Record<string, string | undefined>;
    }>();

    if (SAFE_METHODS.has(request.method.toUpperCase())) {
      return true;
    }
    const skip = this.reflector.getAllAndOverride<boolean | undefined>(SKIP_CSRF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip === true) {
      return true;
    }

    const cookie = request.cookies?.[AUTH_COOKIES.CSRF];
    const header = request.headers[CSRF_HEADER];
    if (typeof cookie !== 'string' || typeof header !== 'string' || !safeEqual(cookie, header)) {
      throw new ForbiddenException(
        'Token CSRF ausente ou inválido. Recarregue a página e tente de novo.',
      );
    }
    return true;
  }
}
