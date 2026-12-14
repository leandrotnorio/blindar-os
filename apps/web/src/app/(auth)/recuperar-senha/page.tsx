import type { Metadata } from 'next';
import Link from 'next/link';
import { RecoverFormCard } from '@/features/auth/auth-forms';
import { isPortalDemo } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Recuperar senha' };

export default function RecoverPasswordPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Portal do cliente</p>
        <h1 className="font-display text-4xl font-medium">Recuperar senha</h1>
        <p className="text-sm text-ink-muted">
          Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.
        </p>
      </div>
      <RecoverFormCard demo={isPortalDemo} />
      <Link href="/entrar" className="w-fit text-sm font-semibold text-azul hover:underline">
        Voltar para o login
      </Link>
    </div>
  );
}
