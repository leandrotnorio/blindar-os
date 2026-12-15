import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FileText, FolderKanban, Headset } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Card, EmptyState, PageHeader, SectionTitle } from '@/components/ui/card';
import { DataSourceNotice } from '@/features/portal/demo-banner';
import { formatDate, formatMoney } from '@/features/portal/format';
import { loadProfile, loadProjects, loadQuotes } from '@/features/portal/portal-data';
import { ProjectCard } from '@/features/portal/project-card';
import { QuoteCard } from '@/features/portal/quote-card';

export const metadata: Metadata = { title: 'Início' };

export default async function PortalHomePage() {
  const [quotes, projects, profile] = await Promise.all([
    loadQuotes(),
    loadProjects(),
    loadProfile(),
  ]);
  const awaiting = quotes.data.filter((quote) => quote.status === 'AGUARDANDO_APROVACAO');
  const recent = quotes.data.slice(0, 3);
  const firstName = profile.data?.name.split(' ')[0];

  return (
    <div className="flex flex-col gap-10">
      <DataSourceNotice source={quotes.source} />

      <PageHeader
        eyebrow="Portal do cliente"
        title={firstName ? `Olá, ${firstName}.` : 'Olá.'}
        description="Acompanhe seus orçamentos, aprove propostas e veja o andamento dos seus projetos."
        actions={
          <ButtonLink href="/portal/solicitar" className="hidden md:inline-flex">
            Solicitar orçamento
          </ButtonLink>
        }
      />

      {awaiting.map((quote) => (
        <Card key={quote.id} className="relative overflow-hidden border-champagne/70">
          <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-champagne" />
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-azul">
                Proposta aguardando sua aprovação
              </p>
              <p className="font-display text-2xl font-medium">{quote.title}</p>
              <p className="text-sm text-ink-muted">
                {formatMoney(quote.total)} · válida até {formatDate(quote.validUntil)}
              </p>
            </div>
            <ButtonLink href={`/portal/orcamentos/${quote.id}`} variant="primary">
              Ver proposta
            </ButtonLink>
          </div>
        </Card>
      ))}

      <section className="flex flex-col gap-4" aria-labelledby="orcamentos-recentes">
        <SectionTitle
          action={
            recent.length > 0 ? (
              <Link
                href="/portal/orcamentos"
                className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-azul"
              >
                Ver todos <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            ) : null
          }
        >
          <span id="orcamentos-recentes">Seus orçamentos</span>
        </SectionTitle>
        {recent.length > 0 ? (
          <div className="flex flex-col gap-3">
            {recent.map((quote) => (
              <QuoteCard key={quote.id} quote={quote} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<FileText aria-hidden className="size-5" />}
            title="Nenhum orçamento ainda"
            text="Conte o que você precisa e nossa equipe prepara uma proposta para a sua obra."
            action={<ButtonLink href="/portal/solicitar">Solicitar orçamento</ButtonLink>}
          />
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="projetos-andamento">
        <SectionTitle>
          <span id="projetos-andamento">Projetos em andamento</span>
        </SectionTitle>
        {projects.data.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {projects.data.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<FolderKanban aria-hidden className="size-5" />}
            title="Nenhum projeto em andamento"
            text="Quando você aprovar uma proposta, o andamento da fabricação e da instalação aparece aqui."
          />
        )}
      </section>

      <Card className="flex flex-col gap-4 bg-grafite p-6 text-mineral sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <Headset aria-hidden className="mt-1 size-6 shrink-0 text-champagne" />
          <div>
            <p className="font-display text-2xl text-champagne">Precisa de ajuda?</p>
            <p className="text-sm text-grafite">
              Fale com nossa equipe sobre um orçamento ou projeto.
            </p>
          </div>
        </div>
        <ButtonLink href="/portal/atendimento" variant="champagne">
          Solicitar atendimento
        </ButtonLink>
      </Card>
    </div>
  );
}
