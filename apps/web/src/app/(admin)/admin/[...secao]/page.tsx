import { notFound } from 'next/navigation';
import { ADMIN_NAV } from '@/features/admin/navigation';

/** Seções do menu ainda não construídas mostram um aviso em vez de erro 404. */
export default async function SecaoEmConstrucaoPage({
  params,
}: {
  params: Promise<{ secao: string[] }>;
}) {
  const { secao } = await params;
  const item = ADMIN_NAV.find((nav) => nav.href === `/admin/${secao.join('/')}`);
  if (!item) {
    notFound();
  }

  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{item.label}</h1>
      <p className="text-sm text-ink-muted">Esta seção será construída nas próximas etapas.</p>
    </section>
  );
}
