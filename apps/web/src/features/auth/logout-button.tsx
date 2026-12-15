'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/cn';
import { send } from '@/features/portal/api-client';

/** Encerra a sessão na API e volta para o login. */
export function LogoutButton({
  className,
  label = 'Sair',
  everywhere = false,
  redirectTo = '/entrar',
}: {
  className?: string;
  label?: string;
  /** Encerra também as sessões abertas em outros dispositivos. */
  everywhere?: boolean;
  /** Tela de acesso para onde voltar: a do portal ou a da equipe. */
  redirectTo?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await send(everywhere ? '/auth/logout-all' : '/auth/logout');
    window.location.assign(redirectTo);
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={busy}
      className={cn('inline-flex items-center gap-2', className)}
    >
      <LogOut aria-hidden className="size-4" />
      {busy ? 'Saindo…' : label}
    </button>
  );
}
