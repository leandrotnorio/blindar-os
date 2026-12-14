import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginFlow } from '@/features/auth/login-flow';
import { isPortalDemo } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Blindar Vidros</p>
        <h1 className="font-display text-4xl font-medium">Entrar</h1>
        <p className="text-sm text-ink-muted">Acompanhe seus orçamentos, propostas e projetos.</p>
      </div>
      <LoginFlow next={next} demo={isPortalDemo} />
      <p className="border-t border-line-soft pt-6 text-sm text-ink-muted">
        Ainda não tem conta?{' '}
        <Link href="/cadastro" className="font-semibold text-azul hover:underline">
          Criar conta de cliente
        </Link>
        <br />
        É da equipe Blindar?{' '}
        <Link href="/equipe/entrar" className="font-semibold text-azul hover:underline">
          Acesso da equipe
        </Link>
      </p>
    </div>
  );
}
