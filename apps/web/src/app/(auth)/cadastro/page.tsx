import type { Metadata } from 'next';
import Link from 'next/link';
import { SignupFormCard } from '@/features/auth/auth-forms';
import { isPortalDemo } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Criar conta' };

export default function SignupPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Portal do cliente</p>
        <h1 className="font-display text-4xl font-medium">Criar conta</h1>
        <p className="text-sm text-ink-muted">
          Com a conta você solicita orçamentos, recebe propostas e acompanha sua obra.
        </p>
      </div>
      <SignupFormCard demo={isPortalDemo} />
      <p className="border-t border-line-soft pt-6 text-sm text-ink-muted">
        Já tem conta?{' '}
        <Link href="/entrar" className="font-semibold text-azul hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
