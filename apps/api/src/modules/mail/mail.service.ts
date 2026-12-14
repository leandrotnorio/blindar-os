import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { ENV, type Env } from '../../config/env';
import { MAILER, type Mailer, type MailMessage } from './mailer';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(
  title: string,
  paragraphs: string[],
  action?: { label: string; url: string },
  highlight?: string,
): string {
  const code = highlight
    ? `<p style="margin:8px 0 24px;font-size:32px;font-weight:700;letter-spacing:.3em;font-family:monospace">${escapeHtml(highlight)}</p>`
    : '';
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${escapeHtml(p)}</p>`).join('');
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#123d5a;color:#ffffff;padding:14px 24px;text-decoration:none;font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-size:12px">${escapeHtml(action.label)}</a></p>`
    : '';
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f1eb;font-family:Arial,sans-serif;color:#171a1d">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="margin:0 0 24px;font-size:18px;font-weight:700;letter-spacing:.04em">BLINDAR VIDROS</p>
<div style="background:#ffffff;padding:32px;border:1px solid #e4e2dc">
<h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(title)}</h1>${code}${body}${button}
</div>
<p style="margin:16px 0 0;font-size:12px;color:#5b636a">Mensagem automática do portal Blindar Vidros. Não responda este e-mail.</p>
</div></body></html>`;
}

/** E-mails transacionais. Falhas de envio são registradas sem derrubar a requisição. */
@Injectable()
export class MailService {
  constructor(
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(ENV) private readonly env: Env,
    @InjectPinoLogger(MailService.name) private readonly logger: PinoLogger,
  ) {}

  private link(path: string, token: string): string {
    const url = new URL(path, this.env.APP_URL);
    url.searchParams.set('token', token);
    return url.toString();
  }

  private async deliver(message: MailMessage): Promise<void> {
    try {
      await this.mailer.send(message);
    } catch (error) {
      this.logger.error({ err: error, subject: message.subject }, 'Falha ao enviar e-mail');
    }
  }

  async sendEmailVerification(to: string, name: string, token: string): Promise<void> {
    const url = this.link('/verificar-email', token);
    const lines = [
      `Olá, ${name}.`,
      'Confirme seu e-mail para ativar sua conta no portal da Blindar Vidros. O link vale por 24 horas.',
      'Se você não criou esta conta, ignore esta mensagem.',
    ];
    await this.deliver({
      to,
      subject: 'Confirme seu e-mail — Blindar Vidros',
      text: `${lines.join('\n\n')}\n\nConfirmar e-mail: ${url}`,
      html: layout('Confirme seu e-mail', lines, { label: 'Confirmar e-mail', url }),
    });
  }

  async sendPasswordReset(to: string, name: string, token: string): Promise<void> {
    const url = this.link('/redefinir-senha', token);
    const lines = [
      `Olá, ${name}.`,
      'Recebemos um pedido para criar uma nova senha. O link vale por 30 minutos e só pode ser usado uma vez.',
      'Se não foi você, ignore esta mensagem: sua senha continua a mesma.',
    ];
    await this.deliver({
      to,
      subject: 'Redefinição de senha — Blindar Vidros',
      text: `${lines.join('\n\n')}\n\nCriar nova senha: ${url}`,
      html: layout('Redefinição de senha', lines, { label: 'Criar nova senha', url }),
    });
  }

  async sendPasswordChanged(to: string, name: string): Promise<void> {
    const lines = [
      `Olá, ${name}.`,
      'A senha da sua conta foi alterada e todas as sessões abertas foram encerradas.',
      'Se não foi você, fale imediatamente com a Blindar Vidros.',
    ];
    await this.deliver({
      to,
      subject: 'Sua senha foi alterada — Blindar Vidros',
      text: lines.join('\n\n'),
      html: layout('Senha alterada', lines),
    });
  }

  /** Código de verificação do login da equipe. */
  async sendLoginCode(to: string, name: string, code: string): Promise<void> {
    const lines = [
      `Olá, ${name}.`,
      `Seu código de acesso ao BLINDAR OS é ${code}. Ele vale por 10 minutos e só pode ser usado uma vez.`,
      'Se não foi você que tentou entrar, troque sua senha imediatamente: alguém pode conhecê-la.',
    ];
    const html = layout('Seu código de acesso', lines, undefined, code);
    await this.deliver({
      to,
      subject: `${code} é seu código de acesso — Blindar Vidros`,
      text: lines.join('\n\n'),
      html,
    });
  }

  private quoteUrl(quoteId: string): string {
    return new URL(`/portal/orcamentos/${quoteId}`, this.env.APP_URL).toString();
  }

  async sendQuoteRequestReceived(
    to: string,
    name: string,
    number: string,
    title: string,
    quoteId: string,
  ) {
    const url = this.quoteUrl(quoteId);
    const lines = [
      `Olá, ${name}.`,
      `Recebemos sua solicitação ${number}: ${title}.`,
      'Nossa equipe vai analisar as informações e as medidas, que são preliminares até a conferência técnica. Você acompanha tudo pelo portal.',
    ];
    await this.deliver({
      to,
      subject: `Recebemos sua solicitação ${number} — Blindar Vidros`,
      text: `${lines.join('\n\n')}\n\nAcompanhar: ${url}`,
      html: layout('Solicitação recebida', lines, { label: 'Acompanhar no portal', url }),
    });
  }

  /** Avisa o cliente quando a equipe precisa de uma informação ou cancela a solicitação. */
  async sendRequestStatusUpdate(
    to: string,
    name: string,
    number: string,
    kind: 'INFORMACOES' | 'CANCELADO',
    message: string,
    quoteId: string,
  ) {
    const url = this.quoteUrl(quoteId);
    const asking = kind === 'INFORMACOES';
    const lines = asking
      ? [
          `Olá, ${name}.`,
          `Para seguir com a solicitação ${number}, nossa equipe precisa de uma informação:`,
          message,
          'Responda pelo atendimento do portal.',
        ]
      : [
          `Olá, ${name}.`,
          `A solicitação ${number} foi cancelada.`,
          `Motivo: ${message}`,
          'Se quiser retomar, fale com a gente pelo atendimento do portal.',
        ];
    await this.deliver({
      to,
      subject: asking
        ? `Precisamos de uma informação sobre ${number} — Blindar Vidros`
        : `Solicitação ${number} cancelada — Blindar Vidros`,
      text: `${lines.join('\n\n')}\n\nVer no portal: ${url}`,
      html: layout(asking ? 'Precisamos de uma informação' : 'Solicitação cancelada', lines, {
        label: 'Ver no portal',
        url,
      }),
    });
  }

  async sendDecisionRecorded(
    to: string,
    name: string,
    number: string,
    decision: 'APROVADO' | 'RECUSADO',
    quoteId: string,
  ) {
    const url = this.quoteUrl(quoteId);
    const approved = decision === 'APROVADO';
    const lines = approved
      ? [
          `Olá, ${name}.`,
          `Registramos a aprovação da proposta ${number}. Obrigado pela confiança!`,
          'Nossa equipe vai entrar em contato para os próximos passos, e o andamento aparece no portal.',
        ]
      : [
          `Olá, ${name}.`,
          `Registramos a recusa da proposta ${number}. Obrigado pelo retorno.`,
          'Se quiser rever algum ponto, fale com a gente pelo atendimento do portal.',
        ];
    await this.deliver({
      to,
      subject: `Proposta ${number} ${approved ? 'aprovada' : 'recusada'} — Blindar Vidros`,
      text: `${lines.join('\n\n')}\n\nVer proposta: ${url}`,
      html: layout(approved ? 'Proposta aprovada' : 'Proposta recusada', lines, {
        label: 'Ver no portal',
        url,
      }),
    });
  }

  /** Alguém tentou criar conta com um e-mail que já existe. Não revelamos isso na tela. */
  async sendAccountAlreadyExists(to: string, name: string): Promise<void> {
    const url = new URL('/recuperar-senha', this.env.APP_URL).toString();
    const lines = [
      `Olá, ${name}.`,
      'Alguém tentou criar uma conta com este e-mail, mas você já tem cadastro.',
      'Se foi você e esqueceu a senha, crie uma nova pelo link abaixo. Se não foi você, ignore esta mensagem.',
    ];
    await this.deliver({
      to,
      subject: 'Você já tem uma conta — Blindar Vidros',
      text: `${lines.join('\n\n')}\n\nRecuperar senha: ${url}`,
      html: layout('Você já tem uma conta', lines, { label: 'Recuperar senha', url }),
    });
  }
}
