/** Perfis de acesso do BLINDAR OS. */
export const ROLES = {
  ADMIN: 'ADMIN',
  COMERCIAL: 'COMERCIAL',
  ORCAMENTISTA: 'ORCAMENTISTA',
  TECNICO: 'TECNICO',
  CLIENTE: 'CLIENTE',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Perfis internos: exigem MFA e acessam o painel administrativo. */
export const INTERNAL_ROLES: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.COMERCIAL,
  ROLES.ORCAMENTISTA,
  ROLES.TECNICO,
];
