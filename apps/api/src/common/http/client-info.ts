import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface ClientInfo {
  ip: string;
  userAgent: string;
  requestId?: string;
}

/** IP e navegador de quem fez a requisição, para sessões e auditoria. */
export const Client = createParamDecorator((_: unknown, context: ExecutionContext): ClientInfo => {
  const request = context.switchToHttp().getRequest<Request & { id?: unknown }>();
  return {
    ip: request.ip ?? 'desconhecido',
    userAgent: String(request.headers['user-agent'] ?? '').slice(0, 300),
    requestId: typeof request.id === 'string' ? request.id : undefined,
  };
});
