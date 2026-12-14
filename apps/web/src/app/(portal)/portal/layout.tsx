import type { ReactNode } from 'react';
import { PortalHeader, PortalTabBar } from '@/features/portal/portal-nav';

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-mineral">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <PortalHeader />
      <main id="conteudo" className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 md:pb-16 lg:pt-12">
        {children}
      </main>
      <PortalTabBar />
    </div>
  );
}
