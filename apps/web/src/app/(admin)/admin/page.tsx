import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  REQUEST_INBOX_FILTER_LABEL,
  REQUEST_INBOX_FILTERS,
  type RequestInboxFilter,
} from '@blindar/contracts';
import { Card, Notice } from '@/components/ui/card';
import { loadRequestSummary } from '@/features/admin/admin-data';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Dashboard' };

const FILTERS = Object.keys(REQUEST_INBOX_FILTERS) as RequestInboxFilter[];

export default async function AdminDashboardPage() {
  const summary = await loadRequestSummary();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="eyebrow">Painel administrativo</p>
        <h1 className="font-display text-4xl font-medium tracking-tight">Dashboard</h1>
      </header>

      {summary.state === 'ok' ? (
        <section aria-labelledby="titulo-solicitacoes" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="titulo-solicitacoes" className="font-display text-2xl font-medium">
              Solicitações
            </h2>
            <Link
              href="/admin/solicitacoes"
              className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-azul"
            >
              Ver todas <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {FILTERS.map((filter) => {
              const count = summary.data.filters[filter];
              const attention = filter === 'novas' && count > 0;
              return (
                <Link key={filter} href={`/admin/solicitacoes?filtro=${filter}`}>
                  <Card
                    as="div"
                    className={cn(
                      'flex h-full flex-col gap-1 p-4 transition-colors hover:border-azul',
                      attention && 'border-champagne bg-champagne/15',
                    )}
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      {REQUEST_INBOX_FILTER_LABEL[filter]}
                    </span>
                    <span className="font-display text-4xl font-medium text-ink">{count}</span>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ) : summary.state === 'sem-permissao' ? (
        <p className="text-sm text-ink-muted">
          Os indicadores do seu perfil chegam com as próximas etapas.
        </p>
      ) : (
        <Notice tone="danger" title="Não foi possível carregar os indicadores">
          Verifique se a API está rodando e atualize a página.
        </Notice>
      )}
    </div>
  );
}
