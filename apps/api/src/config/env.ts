import { z } from 'zod';

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

/**
 * Variáveis de ambiente da API. A aplicação não sobe se alguma estiver ausente ou inválida.
 * As mensagens de erro citam apenas o nome da variável, nunca o valor (pode ser um segredo).
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    WEB_ORIGIN: z.string().url(),
    /** Endereço público do site, usado nos links enviados por e-mail */
    APP_URL: z.string().url().default('http://localhost:3000'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    // Quantos proxies confiáveis existem na frente da API (para identificar o IP real no rate limit)
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),

    /** Segredo de assinatura dos tokens e dos códigos de verificação (mínimo 32 caracteres aleatórios) */
    JWT_ACCESS_SECRET: z.string().min(32, 'precisa ter pelo menos 32 caracteres'),
    /** Cookies só por HTTPS. Padrão: ligado em produção. */
    COOKIE_SECURE: booleanString.optional(),

    SMTP_HOST: z.string().min(1).optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_SECURE: booleanString.default('false'),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    MAIL_FROM: z.string().min(3).default('Blindar Vidros <nao-responda@localhost>'),

    /**
     * Pasta privada dos anexos (fora de qualquer pasta pública do site).
     * Produção com mais de uma instância usa armazenamento S3 (Etapa 10).
     */
    STORAGE_DIR: z
      .string()
      .optional()
      .transform((value) => value || undefined),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.SMTP_HOST) {
      ctx.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'obrigatório em produção' });
    }
    if (env.NODE_ENV === 'production' && !env.APP_URL.startsWith('https://')) {
      ctx.addIssue({
        code: 'custom',
        path: ['APP_URL'],
        message: 'precisa usar https em produção',
      });
    }
  })
  .transform((env) => ({
    ...env,
    COOKIE_SECURE: env.COOKIE_SECURE ?? env.NODE_ENV === 'production',
  }));

export type Env = z.infer<typeof envSchema>;

export const ENV = Symbol('ENV');

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problemas = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Variáveis de ambiente inválidas: ${problemas}`);
  }
  return parsed.data;
}
