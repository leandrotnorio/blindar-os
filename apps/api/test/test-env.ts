import { loadEnv, type Env } from '../src/config/env';

/** Variáveis usadas nos testes. Segredos fixos servem só para teste. */
export const TEST_ENV_VARS = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  WEB_ORIGIN: 'http://localhost:3000',
  APP_URL: 'http://localhost:3000',
  DATABASE_URL:
    process.env.DATABASE_URL ?? 'postgresql://blindar:blindar_local@localhost:5432/blindar_os_test',
  REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'segredo-de-teste-com-mais-de-32-caracteres',
  // 32 bytes em base64 ("0123456789abcdef0123456789abcdef")
  MFA_ENCRYPTION_KEY: 'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=',
} as const;

export function testEnv(overrides: Record<string, string> = {}): Env {
  return loadEnv({ ...TEST_ENV_VARS, ...overrides });
}
