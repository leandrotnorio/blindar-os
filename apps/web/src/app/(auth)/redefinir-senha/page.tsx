import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPassword } from '@/features/auth/token-pages';

export const metadata: Metadata = { title: 'Criar nova senha' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Blindar Vidros</p>
        <h1 className="font-display text-4xl font-medium">Criar nova senha</h1>
        <p className="text-sm text-ink-muted">
          O link vale por 30 minutos e só pode ser usado uma vez.
        </p>
      </div>
      <ResetPassword token={token} />
      <Link href="/entrar" className="w-fit text-sm font-semibold text-azul hover:underline">
        Ir para o login
      </Link>
    </div>
  );
}
