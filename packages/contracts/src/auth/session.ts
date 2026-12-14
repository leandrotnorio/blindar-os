import type { Permission } from './permissions';
import type { Role } from './roles';

/** Nomes dos cookies de sessão, usados pela API e pelo middleware do site. */
export const AUTH_COOKIES = {
  /** JWT de acesso, 10 minutos */
  ACCESS: 'bo_at',
  /** Refresh token opaco, 14 dias, trocado a cada uso */
  REFRESH: 'bo_rt',
  /** Etapa intermediária do login da equipe (código MFA), 5 minutos */
  MFA_PENDING: 'bo_mfa',
  /** Token anti-CSRF lido pelo navegador e devolvido no cabeçalho */
  CSRF: 'csrf_token',
} as const;

export const CSRF_HEADER = 'x-csrf-token';

export const ACCESS_TOKEN_TTL_SECONDS = 10 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 14 * 24 * 60 * 60;

/** Política de senha: as mesmas regras no formulário e na API. */
export const PASSWORD_POLICY = { minLength: 12, maxLength: 128 } as const;

/** Resposta do login: o que o site deve fazer em seguida. */
export type LoginNextStep =
  | { next: 'DONE'; redirectTo: string }
  | { next: 'MFA' }
  | { next: 'MFA_SETUP' };

export interface MeResponse {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  permissions: Permission[];
  customerId: string | null;
}
