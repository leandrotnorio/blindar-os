/**
 * Modo de demonstração do portal: telas com dados de exemplo e sem chamar a API.
 *
 * - Em desenvolvimento: basta PORTAL_DEMO=true.
 * - Publicado (NODE_ENV=production, como na Vercel): exige também
 *   DEMO_PUBLICO=true. É para a versão de demonstração sem API; um site de
 *   produção de verdade nunca deve ter essas variáveis.
 */
export const isPortalDemo =
  process.env.PORTAL_DEMO === 'true' &&
  (process.env.NODE_ENV !== 'production' || process.env.DEMO_PUBLICO === 'true');

/** Versão pública de demonstração (sem API, banco nem login de verdade). */
export const isPublicDemo = isPortalDemo && process.env.NODE_ENV === 'production';
