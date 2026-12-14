import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { Prisma } from '@blindar/db';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditEntry {
  action: string;
  actorId?: string | null;
  entity?: string;
  entityId?: string;
  client?: ClientInfo;
  /** Nunca incluir senhas, tokens ou códigos. */
  metadata?: Prisma.InputJsonValue;
}

/**
 * Registro de auditoria. Uma falha ao auditar não derruba a operação do
 * usuário, mas fica registrada no log de erros para investigação.
 */
@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectPinoLogger(AuditService.name) private readonly logger: PinoLogger,
  ) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: entry.action,
          actorId: entry.actorId ?? null,
          entity: entry.entity,
          entityId: entry.entityId,
          ipAddress: entry.client?.ip,
          userAgent: entry.client?.userAgent,
          requestId: entry.client?.requestId,
          metadata: entry.metadata,
        },
      });
    } catch (error) {
      this.logger.error({ err: error, action: entry.action }, 'Falha ao gravar auditoria');
    }
  }
}
