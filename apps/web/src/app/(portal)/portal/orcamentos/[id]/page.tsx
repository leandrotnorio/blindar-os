import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Check, Download, FileText, Image as ImageIcon, Ruler } from 'lucide-react';
import {
  CLIENT_STATUS_LABEL,
  CLIENT_STATUS_TIMELINE,
  type ClientQuoteStatus,
} from '@blindar/contracts';
import { getCategory } from '@blindar/quote-rules';
import { buttonClass } from '@/components/ui/button';
import { Card, Notice } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataSourceNotice } from '@/features/portal/demo-banner';
import { formatDate, formatDateTime, formatMoney, formatSize } from '@/features/portal/format';
import { loadQuote } from '@/features/portal/portal-data';
import { QuoteDecision } from '@/features/portal/quote-decision';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Orçamento' };

/** Estados que aparecem dentro da etapa "Em análise" da linha do tempo. */
const STEP_ALIAS: Partial<Record<ClientQuoteStatus, ClientQuoteStatus>> = {
  PRECISA_INFORMACOES: 'EM_ANALISE',
  MEDICAO: 'EM_ANALISE',
};

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: quote, source } = await loadQuote(id);
  if (!quote) {
    notFound();
  }

  const category = getCategory(quote.categoryId);
  const reached = new Map(quote.timeline.map((step) => [step.status, step.at]));
  // Encerrados mostram o caminho real; os demais, o fluxo completo esperado
  const closed = quote.status === 'RECUSADO' || quote.status === 'CANCELADO';
  const timeline: ClientQuoteStatus[] = closed
    ? [
        ...quote.timeline.map((step) => step.status).filter((status) => status !== quote.status),
        quote.status,
      ]
    : [...CLIENT_STATUS_TIMELINE];
  const currentStep = STEP_ALIAS[quote.status] ?? quote.status;
  const hasPrice = quote.total !== undefined;

  return (
    <div className="flex flex-col gap-8">
      <DataSourceNotice source={source} />

      <Link
        href="/portal/orcamentos"
        className="flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-azul"
      >
        <ArrowLeft aria-hidden className="size-4" /> Orçamentos
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={quote.status} />
          <span className="text-sm text-ink-muted">
            {quote.number}
            {quote.versionLabel ? ` · ${quote.versionLabel}` : ''}
          </span>
        </div>
        <h1 className="font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
          {quote.title}
        </h1>
        <p className="text-sm text-ink-muted">
          {category?.name} · Solicitado em {formatDate(quote.requestedAt)}
          {quote.issuedAt ? ` · Proposta emitida em ${formatDate(quote.issuedAt)}` : ''}
        </p>
      </header>

      {quote.pendingQuestion ? (
        <Notice tone="warning" title="Precisamos de uma informação sua">
          {quote.pendingQuestion}{' '}
          <Link href="/portal/atendimento" className="font-semibold underline">
            Responder
          </Link>
        </Notice>
      ) : null}

      {/* Linha do tempo */}
      <Card className="p-5 sm:p-6">
        <h2 className="sr-only">Andamento</h2>
        <ol className="flex flex-col gap-4 md:flex-row md:gap-0">
          {timeline.map((status, index) => {
            const at = reached.get(status);
            const isCurrent = status === currentStep;
            const done = at !== undefined && !isCurrent;
            return (
              <li
                key={status}
                className="flex items-center gap-3 md:flex-1 md:flex-col md:items-start md:gap-2"
              >
                <div className="flex items-center md:w-full">
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                      done && 'border-azul bg-azul text-white',
                      isCurrent && 'border-champagne bg-champagne text-grafite',
                      !done && !isCurrent && 'border-line text-ink-muted',
                    )}
                  >
                    {done ? <Check aria-hidden className="size-4" /> : index + 1}
                  </span>
                  {index < timeline.length - 1 ? (
                    <span
                      aria-hidden
                      className={cn('hidden h-px flex-1 md:block', done ? 'bg-azul' : 'bg-line')}
                    />
                  ) : null}
                </div>
                <div className="flex flex-col md:pr-4">
                  <span
                    className={cn(
                      'text-sm',
                      isCurrent ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-ink-muted',
                    )}
                  >
                    {CLIENT_STATUS_LABEL[isCurrent ? quote.status : status]}
                  </span>
                  {at ? <span className="text-xs text-ink-muted">{formatDateTime(at)}</span> : null}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="flex flex-col gap-6">
          {quote.measuresArePreliminary ? (
            <Notice tone="info" title="Medidas preliminares">
              <span className="flex items-start gap-2">
                <Ruler aria-hidden className="mt-0.5 size-4 shrink-0" />
                As medidas informadas serão conferidas pela nossa equipe técnica antes da
                fabricação. A proposta final considera a medição técnica.
              </span>
            </Notice>
          ) : null}

          <Card>
            <h2 className="border-b border-line-soft px-5 py-4 font-display text-2xl font-medium sm:px-6">
              Itens do projeto
            </h2>
            <ul className="divide-y divide-line-soft">
              {quote.items.map((item, index) => (
                <li
                  key={`${item.description}-${index}`}
                  className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:justify-between sm:px-6"
                >
                  <div className="flex flex-col gap-2">
                    <p className="font-medium text-ink">
                      {item.quantity > 1 ? `${item.quantity} × ` : ''}
                      {item.description}
                    </p>
                    {item.measures ? (
                      <p className="text-sm text-ink-muted">Medidas: {item.measures}</p>
                    ) : null}
                    <ul className="flex flex-wrap gap-2">
                      {item.specs.map((spec) => (
                        <li
                          key={spec}
                          className="rounded-full bg-mineral px-3 py-1 text-xs text-carvao"
                        >
                          {spec}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {hasPrice ? (
                    <span className="shrink-0 font-semibold text-ink">
                      {formatMoney(item.total)}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>

          {hasPrice ? (
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-2xl font-medium">Condições</h2>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <Detail
                  label="Serviços incluídos"
                  value={quote.servicesIncluded.join(', ') || '—'}
                />
                <Detail label="Condições de pagamento" value={quote.paymentTerms} />
                <Detail label="Prazo estimado" value={quote.deliveryEstimate} />
                <Detail label="Garantia" value={quote.warranty} />
                {quote.notes ? <Detail label="Observações" value={quote.notes} wide /> : null}
              </dl>
            </Card>
          ) : null}

          {quote.attachments && quote.attachments.length > 0 ? (
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-2xl font-medium">Seus arquivos</h2>
              <ul className="mt-4 flex flex-col divide-y divide-line-soft">
                {quote.attachments.map((file) => (
                  <li key={file.id}>
                    <a
                      href={`/api/portal/attachments/${file.id}`}
                      className="flex min-h-12 items-center gap-3 text-sm text-ink hover:text-azul"
                    >
                      {file.mimeType === 'application/pdf' ? (
                        <FileText aria-hidden className="size-4 shrink-0 text-azul" />
                      ) : (
                        <ImageIcon aria-hidden className="size-4 shrink-0 text-azul" />
                      )}
                      <span className="min-w-0 flex-1 truncate">{file.name}</span>
                      <span className="shrink-0 text-xs text-ink-muted">
                        {formatSize(file.sizeBytes)}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-28">
          <Card className="flex flex-col gap-5 p-5 sm:p-6">
            {hasPrice ? (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  Valor total
                </span>
                <span className="font-display text-4xl font-medium text-ink">
                  {formatMoney(quote.total)}
                </span>
                {quote.validUntil ? (
                  <span className="text-sm text-ink-muted">
                    Proposta válida até {formatDate(quote.validUntil)}
                  </span>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <span className="font-display text-2xl font-medium">Proposta em preparo</span>
                <span className="text-sm text-ink-muted">
                  Avisaremos assim que a proposta estiver pronta para sua análise.
                </span>
              </div>
            )}

            {quote.pdfUrl ? (
              <a href={quote.pdfUrl} className={buttonClass({ variant: 'secondary', block: true })}>
                <Download aria-hidden className="size-4" /> Baixar PDF
              </a>
            ) : null}

            {quote.canDecide && !quote.decision ? (
              <QuoteDecision
                quoteId={quote.id}
                quoteNumber={quote.number}
                demo={source === 'demo'}
              />
            ) : null}

            {quote.decision ? (
              <Notice tone={quote.decision.kind === 'APROVADO' ? 'success' : 'info'}>
                {quote.decision.kind === 'APROVADO'
                  ? 'Você aprovou esta proposta'
                  : 'Você recusou esta proposta'}{' '}
                em {formatDateTime(quote.decision.at)}.
              </Notice>
            ) : null}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value, wide }: { label: string; value?: string; wide?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1', wide && 'sm:col-span-2')}>
      <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</dt>
      <dd className="text-ink">{value ?? '—'}</dd>
    </div>
  );
}
