import { CLIENT_STATUS_LABEL, type ClientQuoteStatus } from '@blindar/contracts';
import { cn } from '@/lib/cn';

const tones: Record<ClientQuoteStatus, string> = {
  RECEBIDA: 'bg-mineral text-carvao',
  PRECISA_INFORMACOES: 'bg-warning-soft text-warning',
  EM_ANALISE: 'bg-brand-50 text-azul',
  MEDICAO: 'bg-brand-50 text-azul',
  AGUARDANDO_APROVACAO: 'bg-champagne/25 text-grafite',
  APROVADO: 'bg-success-soft text-success',
  RECUSADO: 'bg-mineral text-ink-muted',
  EM_EXECUCAO: 'bg-brand-50 text-azul',
  CONCLUIDO: 'bg-success-soft text-success',
  CANCELADO: 'bg-mineral text-ink-muted',
};

export function StatusBadge({ status }: { status: ClientQuoteStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]',
        tones[status],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {CLIENT_STATUS_LABEL[status]}
    </span>
  );
}
