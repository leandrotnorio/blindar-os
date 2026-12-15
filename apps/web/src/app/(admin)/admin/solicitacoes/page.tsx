import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Paperclip, Ruler, Search } from 'lucide-react';
import {
  REQUEST_INBOX_FILTER_LABEL,
  REQUEST_INBOX_FILTERS,
  type RequestInboxFilter,
} from '@blindar/contracts';
import { CATEGORIES, CATEGORY_IDS } from '@blindar/quote-rules';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState, Notice } from '@/components/ui/card';
import { fieldClass } from '@/components/ui/field';
import { loadRequests, loadRequestSummary } from '@/features/admin/admin-data';
import { RequestStatus } from '@/features/admin/request-status';
import { ModelIllustration } from '@/features/catalog/model-illustration';
import { formatDateTime } from '@/features/portal/format';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Solicitações' };

const FILTERS = Object.keys(REQUEST_INBOX_FILTERS) as RequestInboxFilter[];

type SearchParams = { filtro?: string; categoria?: string; q?: string; pagina?: string };

function hrefWith(current: SearchParams, changes: Partial<SearchParams>): string {
  const merged = { ...current, ...changes };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) {
      query.set(key, value);
    }
  }
  return query.size > 0 ? `/admin/solicitacoes?${query.toString()}` : '/admin/solicitacoes';
}

export default async function SolicitacoesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  // Só valores conhecidos seguem para a API
  const filter = FILTERS.find((item) => item === params.filtro);
  const category = CATEGORY_IDS.find((item) => item === params.categoria);
  const q = params.q?.trim().slice(0, 80) || undefined;
  const page = Math.max(1, Number.parseInt(params.pagina ?? '1', 10) || 1);
  const current: SearchParams = { filtro: filter, categoria: category, q };

  const [list, summary] = await Promise.all([
    loadRequests({ filter, category, q, page }),
    loadRequestSummary(),
  ]);

  if (list.state === 'sem-permissao') {
    return <Notice tone="warning">Seu perfil não tem acesso às solicitações.</Notice>;
  }

  const counts = summary.state === 'ok' ? summary.data.filters : undefined;
  const totalPages = list.state === 'ok' ? Math.ceil(list.data.total / list.data.pageSize) : 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="eyebrow">Atendimento comercial</p>
        <h1 className="font-display text-4xl font-medium tracking-tight">Solicitações</h1>
        <p className="text-sm text-ink-muted">
          Pedidos de orçamento enviados pelos clientes no portal, do mais recente para o mais
          antigo.
        </p>
      </header>

      {/* Filtros por fase */}
      <nav aria-label="Filtrar por fase" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <FilterChip
          href={hrefWith(current, { filtro: undefined, pagina: undefined })}
          active={!filter}
        >
          Todas{summary.state === 'ok' ? ` · ${summary.data.total}` : ''}
        </FilterChip>
        {FILTERS.map((item) => (
          <FilterChip
            key={item}
            href={hrefWith(current, { filtro: item, pagina: undefined })}
            active={filter === item}
            highlight={item === 'novas' && (counts?.novas ?? 0) > 0}
          >
            {REQUEST_INBOX_FILTER_LABEL[item]}
            {counts ? ` · ${counts[item]}` : ''}
          </FilterChip>
        ))}
      </nav>

      {/* Busca e categoria: formulário comum, funciona sem JavaScript */}
      <form className="flex flex-col gap-3 sm:flex-row" action="/admin/solicitacoes">
        {filter ? <input type="hidden" name="filtro" value={filter} /> : null}
        <label className="relative flex-1">
          <span className="sr-only">Buscar</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder="Número, nome ou e-mail do cliente"
            className={cn(fieldClass, 'pl-10')}
          />
        </label>
        <label className="sm:w-60">
          <span className="sr-only">Categoria</span>
          <select name="categoria" defaultValue={category ?? ''} className={fieldClass}>
            <option value="">Todas as categorias</option>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClass({ variant: 'secondary' })}>
          Filtrar
        </button>
      </form>

      {list.state === 'indisponivel' || list.state === 'nao-encontrado' ? (
        <Notice tone="danger" title="Não foi possível carregar as solicitações">
          Verifique se a API está rodando e atualize a página.
        </Notice>
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList aria-hidden className="size-5" />}
          title={filter || category || q ? 'Nada encontrado' : 'Nenhuma solicitação ainda'}
          text={
            filter || category || q
              ? 'Nenhuma solicitação corresponde a estes filtros.'
              : 'Quando um cliente enviar um pedido pelo portal, ele aparece aqui.'
          }
        />
      ) : (
        <Card as="div">
          <ul className="divide-y divide-line-soft">
            {list.data.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/admin/solicitacoes/${item.id}`}
                  className="flex gap-4 px-4 py-4 transition-colors hover:bg-mineral/60 sm:px-5"
                >
                  <ModelIllustration
                    category={item.categoryId}
                    type={item.type}
                    className="hidden h-16 w-20 shrink-0 rounded-card sm:block"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <RequestStatus status={item.status} />
                      <span className="text-xs text-ink-muted">{item.number}</span>
                    </div>
                    <p className="truncate font-medium text-ink">{item.title}</p>
                    <p className="truncate text-sm text-ink-muted">
                      {item.customerName}
                      {item.city ? ` · ${item.city}` : ''}
                      {item.timeline ? ` · Prazo: ${item.timeline}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
                      {item.needsOnSiteMeasurement ? (
                        <span className="flex items-center gap-1">
                          <Ruler aria-hidden className="size-3.5" /> Medição no local
                        </span>
                      ) : null}
                      {item.attachmentCount > 0 ? (
                        <span className="flex items-center gap-1">
                          <Paperclip aria-hidden className="size-3.5" />
                          {item.attachmentCount}{' '}
                          {item.attachmentCount === 1 ? 'arquivo' : 'arquivos'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className="hidden shrink-0 text-xs text-ink-muted md:block">
                    {formatDateTime(item.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link
              href={hrefWith(current, { pagina: String(page - 1) })}
              className={buttonClass({ variant: 'ghost', size: 'sm' })}
            >
              <ChevronLeft aria-hidden className="size-4" /> Anterior
            </Link>
          ) : (
            <span />
          )}
          <span className="text-ink-muted">
            Página {page} de {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={hrefWith(current, { pagina: String(page + 1) })}
              className={buttonClass({ variant: 'ghost', size: 'sm' })}
            >
              Próxima <ChevronRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}

function FilterChip({
  href,
  active,
  highlight,
  children,
}: {
  href: string;
  active: boolean;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors',
        active ? 'border-azul bg-azul text-white' : 'border-line text-ink hover:border-azul',
        highlight && !active && 'border-champagne bg-champagne/20 font-semibold',
      )}
    >
      {children}
    </Link>
  );
}
