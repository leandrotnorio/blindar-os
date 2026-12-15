import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Notice } from '@/components/ui/card';
import { LoginFlow } from '@/features/auth/login-flow';
import { isPublicDemo } from '@/lib/demo-mode';

export const metadata: Metadata = { title: 'Acesso da equipe' };

export default async function EquipeLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Portal do administrador</p>
        <h1 className="font-display text-4xl font-medium">Acesso da equipe</h1>
        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-azul" />
          Depois da senha, enviamos um código de 6 números para o seu e-mail.
        </p>
      </div>
      {isPublicDemo ? (
        <Notice tone="info" title="Versão de demonstração">
          O painel da equipe funciona quando a API e o banco estiverem publicados. Nesta versão dá
          para conhecer o portal do cliente com dados de exemplo.
        </Notice>
      ) : (
        <LoginFlow next={next ?? '/admin'} demo={false} />
      )}
      <p className="border-t border-line-soft pt-6 text-sm text-ink-muted">
        É cliente?{' '}
        <Link href="/entrar" className="font-semibold text-azul hover:underline">
          Entrar no portal do cliente
        </Link>
      </p>
    </div>
  );
}
