import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { REFRESH_TOKEN_TTL_SECONDS } from '@blindar/contracts';
import { generateToken, sha256 } from '../../common/crypto/secure-token';
import type { ClientInfo } from '../../common/http/client-info';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { REFRESH_REUSE_GRACE_MS } from './auth.constants';

export interface RotatedSession {
  userId: string;
  sessionId: string;
  refreshToken: string;
}

/**
 * Sessões e refresh tokens. Cada uso do refresh token gera outro e invalida o
 * anterior (rotação). Se um token já trocado aparecer de novo, alguém o copiou:
 * a sessão inteira é encerrada.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(userId: string, client: ClientInfo, { mfaVerified }: { mfaVerified: boolean }) {
    const refreshToken = generateToken();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
    const session = await this.prisma.session.create({
      data: {
        userId,
        expiresAt,
        ipAddress: client.ip,
        userAgent: client.userAgent,
        mfaVerifiedAt: mfaVerified ? new Date() : null,
        refreshTokens: { create: { tokenHash: sha256(refreshToken), expiresAt } },
      },
      select: { id: true },
    });
    return { sessionId: session.id, refreshToken };
  }

  async rotate(refreshToken: string, client: ClientInfo): Promise<RotatedSession> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: { session: true },
    });
    if (!record) {
      throw new UnauthorizedException();
    }

    const now = new Date();
    const { session } = record;

    if (record.usedAt) {
      if (now.getTime() - record.usedAt.getTime() < REFRESH_REUSE_GRACE_MS && !session.revokedAt) {
        throw new ConflictException('Sessão renovada por outra aba. Tente de novo.');
      }
      await this.revoke(session.id, 'reuso de refresh token');
      await this.audit.record({
        action: 'auth.refresh.reuso_detectado',
        actorId: session.userId,
        entity: 'Session',
        entityId: session.id,
        client,
      });
      throw new UnauthorizedException();
    }

    if (session.revokedAt || session.expiresAt <= now || record.expiresAt <= now) {
      throw new UnauthorizedException();
    }

    const nextToken = generateToken();
    const rotated = await this.prisma.$transaction(async (tx) => {
      const marked = await tx.refreshToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: now },
      });
      if (marked.count !== 1) {
        return false;
      }
      await tx.refreshToken.create({
        data: { sessionId: session.id, tokenHash: sha256(nextToken), expiresAt: session.expiresAt },
      });
      await tx.session.update({ where: { id: session.id }, data: { lastUsedAt: now } });
      return true;
    });
    if (!rotated) {
      throw new ConflictException('Sessão renovada por outra aba. Tente de novo.');
    }

    return { userId: session.userId, sessionId: session.id, refreshToken: nextToken };
  }

  /** Sessão de um refresh token, sem trocá-lo (usada no logout). */
  async findSessionIdByRefreshToken(refreshToken: string): Promise<string | null> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      select: { sessionId: true },
    });
    return record?.sessionId ?? null;
  }

  async revoke(sessionId: string, reason: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  async revokeAllForUser(userId: string, reason: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  /** Sessão válida: existe, não foi encerrada e não expirou. */
  async isActive(sessionId: string, userId: string): Promise<boolean> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { userId: true, revokedAt: true, expiresAt: true },
    });
    return Boolean(
      session && session.userId === userId && !session.revokedAt && session.expiresAt > new Date(),
    );
  }
}
