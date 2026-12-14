import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '@blindar/quote-rules';
import { PageHeader } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Solicitar orçamento' };

export default function RequestCategoryPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Novo orçamento"
        title="O que você precisa?"
        description="Escolha a categoria do projeto. Em seguida pediremos só as informações necessárias para ela."
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category, index) => (
          <li key={category.id}>
            <Link
              href={`/portal/solicitar/${category.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-surface transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:border-prata hover:shadow-[0_28px_50px_-30px_rgba(23,26,29,0.45)]"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-prata">
                <Image
                  src={category.image}
                  alt=""
                  fill
                  priority={index < 4}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h2 className="font-display text-2xl font-medium leading-tight">{category.name}</h2>
                <p className="flex-1 text-sm text-ink-muted">{category.description}</p>
                <span className="mt-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-azul">
                  Começar
                  <ArrowRight
                    aria-hidden
                    className="size-3.5 transition-transform group-hover:translate-x-1"
                  />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
