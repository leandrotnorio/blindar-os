import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// Em desenvolvimento, usa o .env da raiz do monorepo.
const localEnvFile = resolve(process.cwd(), '../../.env');
if (process.env.NODE_ENV !== 'production' && existsSync(localEnvFile)) {
  process.loadEnvFile(localEnvFile);
}

// Sem API_INTERNAL_URL em produção (versão de demonstração sem API), não há repasse de /api
const apiInternalUrl =
  process.env.API_INTERNAL_URL ??
  (process.env.NODE_ENV === 'production' ? undefined : 'http://localhost:4000');
const publicDemo = process.env.DEMO_PUBLICO === 'true';

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // A Content-Security-Policy com nonce entra na Etapa 9, junto com o middleware de sessão.
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
  // A versão de demonstração não aparece em buscadores
  ...(publicDemo ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // O navegador chama /api no mesmo domínio do site; o Next repassa para a API.
  // Assim os cookies de sessão são first-party e o CORS continua fechado.
  async rewrites() {
    return apiInternalUrl
      ? [{ source: '/api/:path*', destination: `${apiInternalUrl}/api/:path*` }]
      : [];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
