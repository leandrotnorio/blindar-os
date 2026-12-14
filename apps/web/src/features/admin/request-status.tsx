import { STAFF_STATUS_LABEL, type QuoteStatus } from '@blindar/contracts';
import { cn } from '@/lib/cn';

const tones: Record<QuoteStatus, string> = {
  SOLICITACAO_RECEBIDA: 'bg-champagne/30 text-grafite',
  AGUARDANDO_INFORMACOES: 'bg-warning-soft text-warning',
  EM_ANALISE_TECNICA: 'bg-brand-50 text-azul',
  AGUARDANDO_MEDICAO: 'bg-brand-50 text-azul',
  EM_COMPOSICAO_CUSTOS: 'bg-brand-50 text-azul',
  ORCAMENTO_ELABORADO: 'bg-brand-50 text-azul',
  ORCAMENTO_ENVIADO: 'bg-mineral text-carvao',
  AGUARDANDO_APROVACAO: 'bg-mineral text-carvao',
  APROVADO: 'bg-success-soft text-success',
  RECUSADO: 'bg-mineral text-ink-muted',
  EM_EXECUCAO: 'bg-success-soft text-success',
  CONCLUIDO: 'bg-success-soft text-success',
  CANCELADO: 'bg-mineral text-ink-muted',
};

/** Estado como a equipe vê (os 13 estados do fluxo comercial). */
export function RequestStatus({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]',
        tones[status],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {STAFF_STATUS_LABEL[status]}
    </span>
  );
}
