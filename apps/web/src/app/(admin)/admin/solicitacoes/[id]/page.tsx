import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CalendarClock,
  FileText,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Ruler,
  TriangleAlert,
} from 'lucide-react';
import { CLIENT_STATUS_LABEL } from '@blindar/contracts';
import { Card, Notice } from '@/components/ui/card';
import { loadRequest } from '@/features/admin/admin-data';
import { RequestStatus } from '@/features/admin/request-status';
import { StatusChange } from '@/features/admin/status-change';
import type { DescribedField } from '@/features/admin/types';
import { ModelIllustration } from '@/features/catalog/model-illustration';
import { formatDateTime, formatSize } from '@/features/portal/format';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Solicitação' };

export default async function SolicitacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadRequest(id);
  if (loaded.state === 'nao-encontrado') {
    notFound();
  }
  if (loaded.state === 'sem-permissao') {
    return <Notice tone="warning">Seu perfil não tem acesso a esta solicitação.</Notice>;
  }
  if (loaded.state === 'indisponivel') {
    return (
      <Notice tone="danger" title="Não foi possível carregar a solicitação">
        Verifique se a API está rodando e atualize a página.
      </Notice>
    );
  }

  const request = loaded.data;
  const address = request.address;
  const guidance = request.details.filter((row) => row.needsGuidance);
  const whatsapp = request.customer.phone?.replace(/\D/g, '');

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/solicitacoes"
        className="flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-azul"
      >
        <ArrowLeft aria-hidden className="size-4" /> Solicitações
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <RequestStatus status={request.status} />
          <span className="text-sm text-ink-muted">{request.number}</span>
          <span className="text-xs text-ink-muted">
            Cliente vê: {CLIENT_STATUS_LABEL[request.clientStatus]}
          </span>
        </div>
        <h1 className="font-display text-4xl font-medium leading-[1.05] tracking-tight">
          {request.title}
        </h1>
        <p className="text-sm text-ink-muted">
          Recebida em {formatDateTime(request.createdAt)} · Ambiente: {request.environment}
        </p>
      </header>

      {guidance.length > 0 ? (
        <Notice tone="warning" title="O cliente pediu orientação técnica">
          Em: {guidance.map((row) => row.label).join(', ')}.
        </Notice>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
        <div className="flex flex-col gap-6">
          {/* Modelo e especificações */}
          <Card className="flex flex-col gap-5 p-5 sm:flex-row sm:p-6">
            <ModelIllustration
              category={request.categoryId}
              type={request.type}
              title={`Desenho ilustrativo: ${request.typeName}`}
              className="h-36 w-full shrink-0 rounded-card sm:w-48"
            />
            <div className="flex min-w-0 flex-col gap-3">
              <div>
                <p className="eyebrow">{request.categoryName}</p>
                <h2 className="font-display text-2xl font-medium">{request.typeName}</h2>
                {request.modelDescription ? (
                  <p className="mt-1 text-sm text-ink-muted">{request.modelDescription}</p>
                ) : null}
              </div>
              <Rows rows={request.details} />
            </div>
          </Card>

          {/* Medidas */}
          <Card className="p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-medium">
              <Ruler aria-hidden className="size-5 text-azul" /> Peças e medidas
            </h2>
            {request.needsOnSiteMeasurement ? (
              <p className="mt-2 text-sm text-warning">
                Precisa de medição técnica no local antes do orçamento final.
              </p>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">
                Medidas informadas pelo cliente: preliminares até a conferência técnica.
              </p>
            )}
            <ul className="mt-4 divide-y divide-line-soft">
              {request.items.map((item, index) => (
                <li key={index} className="flex justify-between gap-4 py-3 text-sm">
                  <span className="text-ink">
                    {item.quantity > 1 ? `${item.quantity} × ` : ''}
                    {item.description || `Peça ${index + 1}`}
                  </span>
                  <span className="shrink-0 text-ink-muted">
                    {item.measures ?? 'Medir no local'}
                  </span>
                </li>
              ))}
            </ul>
            {request.technicalNote ? (
              <p className="mt-4 flex items-start gap-2 rounded-card bg-mineral p-3 text-xs text-carvao">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {request.technicalNote}
              </p>
            ) : null}
          </Card>

          {/* Local, prazo e visita */}
          <Card className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-medium">
                <MapPin aria-hidden className="size-5 text-azul" /> Local da instalação
              </h2>
              <address className="text-sm not-italic text-ink">
                {address.street}, {address.number}
                {address.complement ? ` — ${address.complement}` : ''}
                <br />
                {address.district} · {address.city} / {address.state}
                <br />
                CEP {address.cep}
              </address>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-medium">
                <CalendarClock aria-hidden className="size-5 text-azul" /> Prazo e visita
              </h2>
              {request.planning.length + request.visit.length > 0 ? (
                <Rows rows={[...request.planning, ...request.visit]} />
              ) : (
                <p className="text-sm text-ink-muted">Não informado neste pedido.</p>
              )}
            </div>
          </Card>

          {request.notes ? (
            <Card className="p-5 sm:p-6">
              <h2 className="font-display text-xl font-medium">Observações do cliente</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-ink">{request.notes}</p>
            </Card>
          ) : null}

          {/* Arquivos */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-medium">Fotos e arquivos</h2>
            {request.attachments.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">O cliente não enviou arquivos.</p>
            ) : (
              <ul className="mt-3 flex flex-col divide-y divide-line-soft">
                {request.attachments.map((file) => (
                  <li key={file.id}>
                    <a
                      href={`/api/admin/quote-requests/${request.id}/attachments/${file.id}`}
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
            )}
          </Card>

          {/* Histórico */}
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-medium">Histórico</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {request.history.map((entry, index) => (
                <li key={`${entry.at}-${index}`} className="flex gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      index === 0 ? 'bg-champagne' : 'bg-line',
                    )}
                  />
                  <div className="flex flex-col gap-0.5 text-sm">
                    <span className="font-medium text-ink">{entry.label}</span>
                    <span className="text-xs text-ink-muted">
                      {formatDateTime(entry.at)} · {entry.by}
                    </span>
                    {entry.note ? (
                      <p className="mt-1 whitespace-pre-line text-ink-muted">{entry.note}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-8">
          {/* Cliente */}
          <Card className="flex flex-col gap-3 p-5 sm:p-6">
            <p className="eyebrow">Cliente</p>
            <div>
              <p className="font-display text-2xl font-medium">{request.customer.name}</p>
              {request.customer.legalName ? (
                <p className="text-sm text-ink-muted">{request.customer.legalName}</p>
              ) : null}
              <p className="text-xs text-ink-muted">
                {request.customer.isCompany ? 'Pessoa jurídica' : 'Pessoa física'} ·{' '}
                {request.customer.requestCount}{' '}
                {request.customer.requestCount === 1 ? 'solicitação' : 'solicitações'}
              </p>
            </div>
            <a
              href={`mailto:${request.customer.email}?subject=${encodeURIComponent(`Solicitação ${request.number}`)}`}
              className="flex min-h-11 items-center gap-2 text-sm text-azul"
            >
              <Mail aria-hidden className="size-4" /> {request.customer.email}
            </a>
            {request.customer.phone ? (
              <div className="flex flex-wrap gap-x-4">
                <a
                  href={`tel:+55${whatsapp}`}
                  className="flex min-h-11 items-center gap-2 text-sm text-azul"
                >
                  <Phone aria-hidden className="size-4" /> {request.customer.phone}
                </a>
                <a
                  href={`https://wa.me/55${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center text-sm text-azul"
                >
                  WhatsApp
                </a>
              </div>
            ) : (
              <p className="text-xs text-ink-muted">Telefone não informado no cadastro.</p>
            )}
          </Card>

          {/* Andamento */}
          <Card className="flex flex-col gap-3 p-5 sm:p-6">
            <p className="eyebrow">Andamento</p>
            <StatusChange
              quoteId={request.id}
              current={request.status}
              options={request.nextStatuses}
            />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Rows({ rows }: { rows: DescribedField[] }) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col">
          <dt className="text-xs text-ink-muted">{row.label}</dt>
          <dd className={cn('text-ink', row.needsGuidance && 'font-semibold text-warning')}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
