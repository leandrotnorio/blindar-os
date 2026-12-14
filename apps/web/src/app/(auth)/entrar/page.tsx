import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginFormCard } from '@/features/auth/auth-forms';
import { isPortalDemo } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Portal do cliente</p>
        <h1 className="font-display text-4xl font-medium">Entrar</h1>
        <p className="text-sm text-ink-muted">Acesse seus orçamentos e projetos.</p>
      </div>
      <LoginFormCard demo={isPortalDemo} />
      <p className="border-t border-line-soft pt-6 text-sm text-ink-muted">
        Ainda não tem conta?{' '}
        <Link href="/cadastro" className="font-semibold text-azul hover:underline">
          Criar conta
        </Link>
      </p>
    </div>
  );
}
