import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Params } from 'nestjs-pino';
import type { Env } from '../../config/env';

/**
 * Campos que nunca podem aparecer nos logs. A lista cresce junto com os módulos
 * (ex.: CPF/CNPJ na Etapa 3). O corpo das requisições não é registrado.
 */
export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.mfaCode',
  '*.secret',
];

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

/** Reaproveita o X-Request-Id do proxy quando válido; senão cria um novo. */
export function requestId(req: IncomingMessage, res: ServerResponse): string {
  const incoming = req.headers['x-request-id'];
  const id =
    typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Request-Id', id);
  return id;
}

export function loggerParams(env: Env): Params {
  return {
    pinoHttp: {
      level: env.LOG_LEVEL,
      genReqId: requestId,
      redact: { paths: REDACTED_PATHS, censor: '[mascarado]' },
      // Saúde do sistema é consultada a todo momento pelo monitoramento: não polui o log
      autoLogging: { ignore: (req) => req.url === '/api/health' },
      ...(env.NODE_ENV === 'development'
        ? { transport: { target: 'pino-pretty', options: { singleLine: true } } }
        : {}),
    },
  };
}
