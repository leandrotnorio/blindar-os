import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Portal do cliente' };

export default function PortalHomePage() {
  return (
    <section className="rounded-card border border-line bg-surface p-6">
      <h1 className="text-xl font-semibold">Portal do cliente</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Login, solicitação de orçamento e acompanhamento de projetos chegam nas etapas 2 e 4.
      </p>
    </section>
  );
}
