import Link from 'next/link';
import { ArrowRight, Building2, UserRound } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';

const entradas = [
  {
    href: '/portal',
    titulo: 'Portal do cliente',
    descricao: 'Solicite orçamentos, aprove propostas e acompanhe seu projeto.',
    Icone: UserRound,
  },
  {
    href: '/admin',
    titulo: 'Acesso da equipe',
    descricao: 'Painel administrativo, orçamentos e gestão da empresa.',
    Icone: Building2,
  },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <Wordmark subtitle="BLINDAR OS" />
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Como você quer entrar?
        </h1>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2">
        {entradas.map(({ href, titulo, descricao, Icone }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full min-h-32 flex-col justify-between gap-6 rounded-card border border-line bg-surface p-6 transition-colors hover:border-brand-500"
            >
              <Icone aria-hidden className="size-6 text-brand-600" />
              <div className="flex flex-col gap-1">
                <span className="flex items-center gap-2 text-lg font-medium">
                  {titulo}
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
                <span className="text-sm text-ink-muted">{descricao}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
