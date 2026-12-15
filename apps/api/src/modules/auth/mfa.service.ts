import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../config/env';
import { generateNumericCode, hmacSha256, safeEqual } from '../../common/crypto/secure-token';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { MFA_CODE_MAX_ATTEMPTS, MFA_CODE_TTL_MINUTES } from './auth.constants';

export type MfaCheck = 'ok' | 'incorreto' | 'expirado';

/**
 * Verificação em duas etapas da equipe por código enviado ao e-mail.
 * O código vale por 10 minutos, aceita 5 tentativas e só pode ser usado uma vez.
 * Um código novo invalida os anteriores.
 */
@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private hash(challengeId: string, code: string): string {
    return hmacSha256(`${challengeId}:${code}`, this.env.JWT_ACCESS_SECRET);
  }

  async sendCode(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, name: true },
    });
    const code = generateNumericCode();
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.mfaChallenge.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      const challenge = await tx.mfaChallenge.create({
        data: {
          userId,
          codeHash: '',
          expiresAt: new Date(now.getTime() + MFA_CODE_TTL_MINUTES * 60_000),
        },
      });
      await tx.mfaChallenge.update({
        where: { id: challenge.id },
        data: { codeHash: this.hash(challenge.id, code) },
      });
    });

    await this.mail.sendLoginCode(user.email, user.name, code);
  }

  async verify(userId: string, code: string): Promise<MfaCheck> {
    const challenge = await this.prisma.mfaChallenge.findFirst({
      where: { userId, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (
      !challenge ||
      challenge.expiresAt <= new Date() ||
      challenge.attempts >= MFA_CODE_MAX_ATTEMPTS
    ) {
      return 'expirado';
    }

    if (!safeEqual(this.hash(challenge.id, code), challenge.codeHash)) {
      const attempts = challenge.attempts + 1;
      await this.prisma.mfaChallenge.update({
        where: { id: challenge.id },
        data: { attempts, ...(attempts >= MFA_CODE_MAX_ATTEMPTS ? { usedAt: new Date() } : {}) },
      });
      return attempts >= MFA_CODE_MAX_ATTEMPTS ? 'expirado' : 'incorreto';
    }

    // Atualização condicional: o mesmo código não serve duas vezes, nem em pedidos simultâneos
    const used = await this.prisma.mfaChallenge.updateMany({
      where: { id: challenge.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    return used.count === 1 ? 'ok' : 'expirado';
  }
}
