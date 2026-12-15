import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CATEGORY_IDS, getCategory } from '@blindar/quote-rules';
import { PageHeader } from '@/components/ui/card';
import { isPortalDemo } from '@/features/portal/portal-data';
import { RequestWizard } from '@/features/quote-request/request-wizard';

export function generateStaticParams() {
  return CATEGORY_IDS.map((categoria) => ({ categoria }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string }>;
}): Promise<Metadata> {
  const { categoria } = await params;
  return { title: getCategory(categoria)?.name ?? 'Solicitar orçamento' };
}

export default async function RequestFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ categoria: string }>;
  searchParams: Promise<{ modelo?: string }>;
}) {
  const { categoria } = await params;
  const { modelo } = await searchParams;
  const category = getCategory(categoria);
  if (!category) {
    notFound();
  }
  const initialType = category.types.some((type) => type.value === modelo) ? modelo : undefined;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <Link
        href="/portal/solicitar"
        className="flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-azul"
      >
        <ArrowLeft aria-hidden className="size-4" /> Ver todos os modelos
      </Link>
      <PageHeader
        eyebrow="Novo orçamento"
        title={category.name}
        description={category.description}
      />
      <RequestWizard categoryId={category.id} initialType={initialType} demo={isPortalDemo} />
    </div>
  );
}
