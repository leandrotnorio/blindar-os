import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getCategory } from '@blindar/quote-rules';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatDate, formatMoney } from './format';
import type { PortalQuoteSummary } from './types';

export function QuoteCard({ quote }: { quote: PortalQuoteSummary }) {
  const category = getCategory(quote.categoryId);
  return (
    <Link
      href={`/portal/orcamentos/${quote.id}`}
      className="group flex items-center gap-4 rounded-card border border-line-soft bg-surface p-4 transition-[border-color,box-shadow] hover:border-prata hover:shadow-[0_18px_40px_-28px_rgba(23,26,29,0.45)] sm:p-5"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge status={quote.status} />
          <span className="text-xs text-ink-muted">{quote.number}</span>
        </div>
        <p className="truncate font-display text-xl font-medium leading-tight text-ink">
          {quote.title}
        </p>
        <p className="text-xs text-ink-muted">
          {category?.name ?? 'Projeto'} · Solicitado em {formatDate(quote.requestedAt)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {quote.total ? (
          <span className="text-base font-semibold text-ink">{formatMoney(quote.total)}</span>
        ) : (
          <span className="text-xs text-ink-muted">Valor em preparo</span>
        )}
        <ChevronRight
          aria-hidden
          className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5"
        />
      </div>
    </Link>
  );
}
