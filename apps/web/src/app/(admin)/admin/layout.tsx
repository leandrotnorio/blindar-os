import Link from 'next/link';
import type { ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { ADMIN_NAV } from '@/features/admin/navigation';
import { LogoutButton } from '@/features/auth/logout-button';

function NavList() {
  return (
    <ul className="flex flex-col gap-0.5">
      {ADMIN_NAV.map(({ href, label, icon: Icone }) => (
        <li key={href}>
          <Link
            href={href}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <Icone aria-hidden className="size-4 shrink-0" />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Desktop: barra lateral fixa */}
      <aside className="hidden border-r border-line bg-surface lg:flex lg:flex-col lg:gap-6 lg:p-4">
        <div className="px-3 pt-2">
          <Wordmark subtitle="Painel administrativo" />
        </div>
        <nav aria-label="Menu administrativo">
          <NavList />
        </nav>
        <LogoutButton
          redirectTo="/equipe/entrar"
          className="mt-auto min-h-11 px-3 text-sm text-ink-muted hover:text-ink"
        />
      </aside>

      {/* Mobile e tablet: menu compacto que abre sem JavaScript */}
      <header className="border-b border-line bg-surface lg:hidden">
        <details className="group">
          <summary className="flex h-16 cursor-pointer list-none items-center justify-between px-4">
            <Wordmark subtitle="Painel administrativo" />
            <span className="flex size-11 items-center justify-center rounded-lg border border-line">
              <Menu aria-hidden className="size-5" />
              <span className="sr-only">Abrir menu</span>
            </span>
          </summary>
          <nav aria-label="Menu administrativo" className="border-t border-line p-2">
            <NavList />
            <LogoutButton
              redirectTo="/equipe/entrar"
              className="min-h-11 px-3 text-sm text-ink-muted"
            />
          </nav>
        </details>
      </header>

      <main className="px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
