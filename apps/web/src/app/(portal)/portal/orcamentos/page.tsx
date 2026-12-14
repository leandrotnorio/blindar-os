import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import type { ClientQuoteStatus } from '@blindar/contracts';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, PageHeader } from '@/components/ui/card';
import { DataSourceNotice } from '@/features/portal/demo-banner';
import { loadQuotes } from '@/features/portal/portal-data';
import { QuoteCard } from '@/features/portal/quote-card';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Orçamentos' };

interface Filter {
  id: string;
  label: string;
  statuses: ClientQuoteStatus[] | null;
}

const ALL: Filter = { id: 'todos', label: 'Todos', statuses: null };

const FILTERS: Filter[] = [
  ALL,
  { id: 'aprovacao', label: 'Para aprovar', statuses: ['AGUARDANDO_APROVACAO'] },
  {
    id: 'andamento',
    label: 'Em andamento',
    statuses: [
      'RECEBIDA',
      'PRECISA_INFORMACOES',
      'EM_ANALISE',
      'MEDICAO',
      'APROVADO',
      'EM_EXECUCAO',
    ],
  },
  { id: 'encerrados', label: 'Encerrados', statuses: ['CONCLUIDO', 'RECUSADO', 'CANCELADO'] },
];

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { filtro } = await searchParams;
  const active = FILTERS.find((filter) => filter.id === filtro) ?? ALL;
  const quotes = await loadQuotes();
  const visible = active.statuses
    ? quotes.data.filter((quote) => active.statuses?.includes(quote.status))
    : quotes.data;

  return (
    <div className="flex flex-col gap-8">
      <DataSourceNotice source={quotes.source} />
      <PageHeader
        eyebrow="Orçamentos"
        title="Seus orçamentos"
        description="Todas as solicitações e propostas, da mais recente para a mais antiga."
        actions={<ButtonLink href="/portal/solicitar">Novo orçamento</ButtonLink>}
      />

      <nav aria-label="Filtrar orçamentos" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2">
          {FILTERS.map((filter) => {
            const isActive = filter.id === active.id;
            return (
              <li key={filter.id}>
                <Link
                  href={
                    filter.id === 'todos'
                      ? '/portal/orcamentos'
                      : `/portal/orcamentos?filtro=${filter.id}`
                  }
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 items-center rounded-full border px-4 text-sm transition-colors',
                    isActive
                      ? 'border-grafite bg-grafite text-mineral'
                      : 'border-line bg-surface text-ink-muted hover:border-grafite hover:text-ink',
                  )}
                >
                  {filter.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {visible.length > 0 ? (
        <div className="flex flex-col gap-3">
          {visible.map((quote) => (
            <QuoteCard key={quote.id} quote={quote} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FileText aria-hidden className="size-5" />}
          title={active.id === 'todos' ? 'Nenhum orçamento ainda' : 'Nada por aqui'}
          text={
            active.id === 'todos'
              ? 'Suas solicitações e propostas vão aparecer aqui.'
              : 'Nenhum orçamento neste filtro no momento.'
          }
        />
      )}
    </div>
  );
}
