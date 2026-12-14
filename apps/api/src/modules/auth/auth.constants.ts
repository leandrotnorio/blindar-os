/** Tentativas de senha erradas antes do bloqueio temporário. */
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

export const EMAIL_VERIFICATION_TTL_HOURS = 24;
export const PASSWORD_RESET_TTL_MINUTES = 30;
export const MFA_PENDING_TTL_SECONDS = 5 * 60;

/**
 * Janela em que um refresh token já trocado ainda é tolerado sem ser tratado
 * como roubo (duas abas renovando ao mesmo tempo).
 */
export const REFRESH_REUSE_GRACE_MS = 10_000;

/** Versão da política de privacidade aceita no cadastro. */
export const PRIVACY_POLICY_VERSION = '2026-12';

export const JWT_ISSUER = 'blindar-os';
export const ACCESS_AUDIENCE = 'blindar-os-web';
export const MFA_AUDIENCE = 'blindar-os-mfa';
