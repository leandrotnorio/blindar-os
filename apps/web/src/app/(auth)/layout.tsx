import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/wordmark';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Painel da marca */}
      <aside className="relative hidden overflow-hidden bg-grafite lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/categorias/fachadas.jpg"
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
          <p className="eyebrow text-champagne">Portal do cliente</p>
          <p className="font-display text-5xl font-normal leading-[1.05] text-mineral">
            Seu projeto em vidro, acompanhado de perto.
          </p>
          <p className="text-prata">
            Solicite orçamentos, aprove propostas e acompanhe cada etapa da sua obra em um só lugar.
          </p>
        </div>
      </aside>

      {/* Formulário */}
      <div className="flex flex-col">
        <header className="flex h-16 items-center bg-grafite px-4 lg:hidden">
          <Link href="/" aria-label="Blindar Vidros">
            <Logo className="h-9 w-auto" priority />
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
