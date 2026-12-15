import type { CookieOptions, Response } from 'express';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTH_COOKIES,
  REFRESH_TOKEN_TTL_SECONDS,
} from '@blindar/contracts';
import type { Env } from '../../config/env';
import { MFA_PENDING_TTL_SECONDS } from './auth.constants';

/**
 * Cookies de sessão: HttpOnly (o JavaScript da página não lê), SameSite=Strict
 * (não vão em requisições iniciadas por outros sites) e Secure em produção.
 * Ficam no caminho "/" para que o site, que é o mesmo domínio, os repasse à API
 * ao montar as páginas no servidor.
 */
function base(env: Env, maxAgeSeconds: number, httpOnly = true): CookieOptions {
  return {
    httpOnly,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeSeconds * 1000,
  };
}

/** Opções para apagar um cookie: as mesmas da criação, sem prazo. */
function clearOptions(env: Env): CookieOptions {
  return { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'strict', path: '/' };
}

export function setSessionCookies(
  res: Response,
  env: Env,
  tokens: { access: string; refresh: string },
): void {
  res.cookie(AUTH_COOKIES.ACCESS, tokens.access, base(env, ACCESS_TOKEN_TTL_SECONDS));
  res.cookie(AUTH_COOKIES.REFRESH, tokens.refresh, base(env, REFRESH_TOKEN_TTL_SECONDS));
}

export function clearSessionCookies(res: Response, env: Env): void {
  const options = clearOptions(env);
  res.clearCookie(AUTH_COOKIES.ACCESS, options);
  res.clearCookie(AUTH_COOKIES.REFRESH, options);
  res.clearCookie(AUTH_COOKIES.MFA_PENDING, options);
}

export function setMfaPendingCookie(res: Response, env: Env, token: string): void {
  res.cookie(AUTH_COOKIES.MFA_PENDING, token, base(env, MFA_PENDING_TTL_SECONDS));
}

export function clearMfaPendingCookie(res: Response, env: Env): void {
  res.clearCookie(AUTH_COOKIES.MFA_PENDING, clearOptions(env));
}

/** O token CSRF precisa ser lido pelo JavaScript do site, por isso não é HttpOnly. */
export function setCsrfCookie(res: Response, env: Env, token: string): void {
  res.cookie(AUTH_COOKIES.CSRF, token, base(env, REFRESH_TOKEN_TTL_SECONDS, false));
}
