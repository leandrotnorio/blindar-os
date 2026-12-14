import type { QuoteStatus } from './status';

/** Nomes dos 13 estados como a equipe vê no painel. */
export const STAFF_STATUS_LABEL: Record<QuoteStatus, string> = {
  SOLICITACAO_RECEBIDA: 'Nova solicitação',
  AGUARDANDO_INFORMACOES: 'Aguardando informações do cliente',
  EM_ANALISE_TECNICA: 'Em análise técnica',
  AGUARDANDO_MEDICAO: 'Aguardando medição',
  EM_COMPOSICAO_CUSTOS: 'Em composição de custos',
  ORCAMENTO_ELABORADO: 'Orçamento elaborado',
  ORCAMENTO_ENVIADO: 'Orçamento enviado',
  AGUARDANDO_APROVACAO: 'Aguardando aprovação',
  APROVADO: 'Aprovado',
  RECUSADO: 'Recusado',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

/**
 * Mudanças de estado que a equipe faz na fase de solicitação (triagem). As
 * seguintes (custos, proposta, aprovação, execução) ficam com o motor de
 * orçamentos e os projetos, nas próximas etapas.
 */
export const REQUEST_TRANSITIONS: Partial<Record<QuoteStatus, readonly QuoteStatus[]>> = {
  SOLICITACAO_RECEBIDA: [
    'EM_ANALISE_TECNICA',
    'AGUARDANDO_INFORMACOES',
    'AGUARDANDO_MEDICAO',
    'CANCELADO',
  ],
  AGUARDANDO_INFORMACOES: ['EM_ANALISE_TECNICA', 'AGUARDANDO_MEDICAO', 'CANCELADO'],
  EM_ANALISE_TECNICA: [
    'AGUARDANDO_INFORMACOES',
    'AGUARDANDO_MEDICAO',
    'EM_COMPOSICAO_CUSTOS',
    'CANCELADO',
  ],
  AGUARDANDO_MEDICAO: [
    'EM_ANALISE_TECNICA',
    'AGUARDANDO_INFORMACOES',
    'EM_COMPOSICAO_CUSTOS',
    'CANCELADO',
  ],
};

export function nextRequestStatuses(current: QuoteStatus): readonly QuoteStatus[] {
  return REQUEST_TRANSITIONS[current] ?? [];
}

/**
 * Estados em que a nota vai para o cliente (pergunta ou motivo) e por isso é
 * obrigatória. Nos demais, a nota fica só no histórico interno.
 */
export const STATUS_NOTE_TO_CLIENT: readonly QuoteStatus[] = [
  'AGUARDANDO_INFORMACOES',
  'CANCELADO',
];

/** Filtros da caixa de solicitações. */
export const REQUEST_INBOX_FILTERS = {
  novas: ['SOLICITACAO_RECEBIDA'],
  'em-triagem': ['AGUARDANDO_INFORMACOES', 'EM_ANALISE_TECNICA', 'AGUARDANDO_MEDICAO'],
  'em-orcamento': ['EM_COMPOSICAO_CUSTOS', 'ORCAMENTO_ELABORADO'],
  propostas: ['ORCAMENTO_ENVIADO', 'AGUARDANDO_APROVACAO'],
  encerradas: ['APROVADO', 'RECUSADO', 'EM_EXECUCAO', 'CONCLUIDO', 'CANCELADO'],
} as const satisfies Record<string, readonly QuoteStatus[]>;

export type RequestInboxFilter = keyof typeof REQUEST_INBOX_FILTERS;

export const REQUEST_INBOX_FILTER_LABEL: Record<RequestInboxFilter, string> = {
  novas: 'Novas',
  'em-triagem': 'Em triagem',
  'em-orcamento': 'Em orçamento',
  propostas: 'Propostas',
  encerradas: 'Encerradas',
};
