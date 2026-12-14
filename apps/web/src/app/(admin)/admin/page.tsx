import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Dashboard' };

export default function AdminDashboardPage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-sm text-ink-muted">
        Os indicadores aparecem na Etapa 3, lendo dados reais da API. O acesso a esta área passa a
        exigir login e MFA na Etapa 2.
      </p>
    </section>
  );
}
