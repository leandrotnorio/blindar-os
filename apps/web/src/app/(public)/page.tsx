import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, UserRound } from 'lucide-react';
import { Logo } from '@/components/brand/wordmark';

const entradas = [
  {
    href: '/entrar',
    titulo: 'Sou cliente',
    descricao: 'Solicite orçamentos, aprove propostas e acompanhe seu projeto.',
    Icone: UserRound,
  },
  {
    href: '/equipe/entrar',
    titulo: 'Sou da equipe',
    descricao: 'Painel administrativo, orçamentos e gestão da empresa.',
    Icone: Building2,
  },
] as const;

export default function HomePage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-grafite">
      <Image
        src="/categorias/fachadas.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-20"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-b from-grafite/60 via-grafite/80 to-grafite"
      />

      <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-12 px-6 py-16">
        <Logo className="h-14 w-auto self-start sm:h-16" priority />
        <div className="flex flex-col gap-4">
          <p className="eyebrow text-champagne">BLINDAR OS</p>
          <h1 className="font-display text-5xl font-normal leading-[1.02] text-mineral sm:text-6xl">
            Como você quer entrar?
          </h1>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {entradas.map(({ href, titulo, descricao, Icone }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col justify-between gap-8 rounded-card border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:border-champagne"
              >
                <Icone aria-hidden className="size-6 text-champagne" />
                <div className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 font-display text-3xl text-mineral">
                    {titulo}
                    <ArrowRight
                      aria-hidden
                      className="size-5 transition-transform group-hover:translate-x-1"
                    />
                  </span>
                  <span className="text-sm text-prata">{descricao}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
