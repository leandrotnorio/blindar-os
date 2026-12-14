import { Inject, Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import { toDataURL } from 'qrcode';
import { ENV, type Env } from '../../config/env';
import { decryptSecret, encryptSecret } from '../../common/crypto/secure-token';
import { PrismaService } from '../../prisma/prisma.service';

const ISSUER = 'Blindar Vidros';
const STEP_SECONDS = 30;

// Aceita o código do intervalo atual e de um intervalo antes/depois (relógio do celular adiantado ou atrasado)
authenticator.options = { window: 1, step: STEP_SECONDS };

/** MFA por aplicativo autenticador (TOTP), obrigatório para a equipe. */
@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async isEnabled(userId: string): Promise<boolean> {
    const factor = await this.prisma.mfaFactor.findUnique({
      where: { userId },
      select: { enabledAt: true },
    });
    return Boolean(factor?.enabledAt);
  }

  /** Gera (ou regera, se ainda não ativado) o segredo e devolve o QR code para o aplicativo. */
  async startSetup(
    userId: string,
    email: string,
  ): Promise<{ otpauthUrl: string; qrDataUrl: string; secret: string }> {
    const existing = await this.prisma.mfaFactor.findUnique({ where: { userId } });
    if (existing?.enabledAt) {
      throw new Error('MFA já está ativo para este usuário.');
    }
    const secret = authenticator.generateSecret();
    const secretEncrypted = encryptSecret(secret, this.env.MFA_ENCRYPTION_KEY);
    await this.prisma.mfaFactor.upsert({
      where: { userId },
      create: { userId, secretEncrypted },
      update: { secretEncrypted, lastUsedStep: null },
    });
    const otpauthUrl = authenticator.keyuri(email, ISSUER, secret);
    return { otpauthUrl, qrDataUrl: await toDataURL(otpauthUrl), secret };
  }

  /**
   * Confere o código. Cada código só vale uma vez: o intervalo aceito fica
   * registrado e códigos do mesmo intervalo (ou anteriores) são recusados.
   */
  async verify(userId: string, code: string, { activating = false } = {}): Promise<boolean> {
    const factor = await this.prisma.mfaFactor.findUnique({ where: { userId } });
    if (!factor || (!activating && !factor.enabledAt) || (activating && factor.enabledAt)) {
      return false;
    }
    const secret = decryptSecret(factor.secretEncrypted, this.env.MFA_ENCRYPTION_KEY);
    const delta = authenticator.checkDelta(code, secret);
    if (delta === null) {
      return false;
    }
    const step = Math.floor(Date.now() / 1000 / STEP_SECONDS) + delta;
    if (factor.lastUsedStep !== null && step <= factor.lastUsedStep) {
      return false;
    }
    // Atualização condicional: se dois pedidos chegarem juntos com o mesmo código, só um passa
    const updated = await this.prisma.mfaFactor.updateMany({
      where: {
        id: factor.id,
        OR: [{ lastUsedStep: null }, { lastUsedStep: { lt: step } }],
      },
      data: { lastUsedStep: step, ...(activating ? { enabledAt: new Date() } : {}) },
    });
    return updated.count === 1;
  }
}
