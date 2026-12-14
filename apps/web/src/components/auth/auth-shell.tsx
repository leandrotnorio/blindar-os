import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/wordmark';

/**
 * Moldura das telas de acesso: painel da marca à esquerda (só em telas
 * grandes) e o formulário à direita. Cliente e equipe usam textos próprios.
 */
export function AuthShell({
  eyebrow,
  title,
  text,
  image,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Painel da marca */}
      <aside className="relative hidden overflow-hidden bg-grafite lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src={image}
          alt=""
          fill
          sizes="50vw"
          className="object-cover opacity-30"
          priority
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-grafite via-grafite/70 to-grafite/40"
        />
        <Link href="/" className="relative w-fit" aria-label="Blindar Vidros">
          <Logo className="h-12 w-auto" priority />
        </Link>
        <div className="relative flex max-w-md flex-col gap-4">
          <p className="eyebrow text-champagne">{eyebrow}</p>
          <p className="font-display text-5xl font-normal leading-[1.05] text-mineral">{title}</p>
          <p className="text-prata">{text}</p>
        </div>
      </aside>

      {/* Formulário */}
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between gap-4 bg-grafite px-4 lg:hidden">
          <Link href="/" aria-label="Blindar Vidros">
            <Logo className="h-9 w-auto" priority />
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">
            {eyebrow}
          </span>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
