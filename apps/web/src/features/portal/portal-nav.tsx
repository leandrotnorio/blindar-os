'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, FolderKanban, Headset, House, Plus, UserRound } from 'lucide-react';
import { Logo } from '@/components/brand/wordmark';
import { LogoutButton } from '@/features/auth/logout-button';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/portal', label: 'Início', icon: House, exact: true },
  { href: '/portal/orcamentos', label: 'Orçamentos', icon: FileText },
  { href: '/portal/projetos', label: 'Projetos', icon: FolderKanban },
  { href: '/portal/atendimento', label: 'Atendimento', icon: Headset },
] as const;

function useIsActive() {
  const pathname = usePathname();
  return (href: string, exact = false) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function PortalHeader() {
  const isActive = useIsActive();
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-grafite">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:h-[72px]">
        <Link href="/portal" aria-label="Blindar Vidros, início do portal" className="shrink-0">
          <Logo className="h-9 w-auto lg:h-10" priority />
        </Link>

        <nav aria-label="Portal do cliente" className="hidden items-center gap-8 md:flex">
          {NAV.map(({ href, label, ...rest }) => {
            const active = isActive(href, 'exact' in rest);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative py-2 text-sm tracking-wide transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-champagne after:transition-transform after:duration-500',
                  active
                    ? 'text-white after:scale-x-100'
                    : 'text-prata hover:text-white after:scale-x-0',
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/portal/solicitar"
            className={cn(
              buttonClass({ variant: 'champagne', size: 'sm' }),
              'hidden md:inline-flex',
            )}
          >
            Solicitar orçamento
          </Link>
          <Link
            href="/portal/conta"
            aria-label="Minha conta"
            className={cn(
              'flex size-11 items-center justify-center rounded-full text-prata transition-colors hover:bg-white/10 hover:text-white',
              isActive('/portal/conta') && 'text-champagne',
            )}
          >
            <UserRound aria-hidden className="size-5" />
          </Link>
          <LogoutButton
            label="Sair"
            className="hidden min-h-11 rounded-full px-3 text-sm text-prata transition-colors hover:bg-white/10 hover:text-white md:inline-flex"
          />
        </div>
      </div>
    </header>
  );
}

/** Barra inferior no celular, com o pedido de orçamento sempre ao alcance do polegar. */
export function PortalTabBar() {
  const isActive = useIsActive();
  const tabs = [
    { href: '/portal', label: 'Início', icon: House, exact: true },
    { href: '/portal/orcamentos', label: 'Orçamentos', icon: FileText, exact: false },
    { href: '/portal/solicitar', label: 'Solicitar', icon: Plus, exact: false, primary: true },
    { href: '/portal/projetos', label: 'Projetos', icon: FolderKanban, exact: false },
    { href: '/portal/conta', label: 'Conta', icon: UserRound, exact: false },
  ];
  return (
    <nav
      aria-label="Navegação do portal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line-soft bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map(({ href, label, icon: Icon, exact, primary }) => {
          const active = isActive(href, exact);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium',
                  active ? 'text-azul' : 'text-ink-muted',
                )}
              >
                {primary ? (
                  <span className="flex size-9 items-center justify-center rounded-full bg-azul text-white shadow-[0_8px_20px_-8px_rgba(18,61,90,0.8)]">
                    <Icon aria-hidden className="size-5" />
                  </span>
                ) : (
                  <Icon aria-hidden className="size-5" />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
