import type { Metadata } from 'next';
import { VerifyEmail } from '@/features/auth/token-pages';

export const metadata: Metadata = { title: 'Confirmar e-mail' };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Portal do cliente</p>
        <h1 className="font-display text-4xl font-medium">Confirmar e-mail</h1>
      </div>
      <VerifyEmail token={token} />
    </div>
  );
}
