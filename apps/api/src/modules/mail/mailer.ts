import { createTransport, type Transporter } from 'nodemailer';
import type { PinoLogger } from 'nestjs-pino';
import type { Env } from '../../config/env';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** Token de injeção: nos testes é trocado por uma caixa de entrada em memória. */
export const MAILER = Symbol('MAILER');

export class SmtpMailer implements Mailer {
  private readonly transporter: Transporter;

  constructor(private readonly env: Env) {
    this.transporter = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.env.MAIL_FROM, ...message });
  }
}

/**
 * Sem SMTP configurado (apenas fora de produção): registra que um e-mail seria
 * enviado, sem o conteúdo, porque ele contém links com tokens.
 */
export class LogOnlyMailer implements Mailer {
  constructor(private readonly logger: PinoLogger) {}

  async send(message: MailMessage): Promise<void> {
    this.logger.warn(
      { subject: message.subject },
      'SMTP não configurado: e-mail não enviado. Suba o Mailpit (pnpm infra:up) e configure SMTP_HOST.',
    );
  }
}
