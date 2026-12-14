'use client';

import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { Notice } from '@/components/ui/card';
import { send } from './api-client';

type Kind = 'ACESSO' | 'EXCLUSAO';

const LABELS: Record<Kind, { action: string; confirm?: string; done: string }> = {
  ACESSO: {
    action: 'Solicitar cópia dos meus dados',
    done: 'Pedido registrado. Enviaremos a cópia dos seus dados para o e-mail da conta.',
  },
  EXCLUSAO: {
    action: 'Solicitar exclusão da conta',
    confirm:
      'Pedir a exclusão da conta e dos seus dados? Orçamentos aprovados e documentos fiscais continuam guardados pelo prazo exigido em lei.',
    done: 'Pedido de exclusão registrado. Nossa equipe vai confirmar com você por e-mail.',
  },
};

/** Pedidos do titular dos dados (LGPD), registrados direto pela API. */
export function PrivacyActions({ demo }: { demo: boolean }) {
  const [busy, setBusy] = useState<Kind>();
  const [message, setMessage] = useState<{ tone: 'success' | 'danger' | 'info'; text: string }>();
  const [confirming, setConfirming] = useState<Kind>();

  async function request(kind: Kind) {
    if (LABELS[kind].confirm && confirming !== kind) {
      setConfirming(kind);
      return;
    }
    setConfirming(undefined);
    if (demo) {
      setMessage({ tone: 'info', text: 'Modo de demonstração: nenhum pedido foi registrado.' });
      return;
    }
    setBusy(kind);
    const response = await send<{ alreadyOpen?: boolean }>('/portal/privacy-requests', { kind });
    setBusy(undefined);
    if (!response.ok) {
      setMessage({
        tone: 'danger',
        text: response.message ?? 'Não foi possível registrar o pedido.',
      });
    } else if (response.data?.alreadyOpen) {
      setMessage({ tone: 'info', text: 'Você já tem um pedido deste tipo em andamento.' });
    } else {
      setMessage({ tone: 'success', text: LABELS[kind].done });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1 text-sm">
        {(['ACESSO', 'EXCLUSAO'] as const).map((kind) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => void request(kind)}
              disabled={busy !== undefined}
              className="flex min-h-11 items-center gap-3 text-left text-azul hover:underline disabled:opacity-50"
            >
              {kind === 'ACESSO' ? (
                <Download aria-hidden className="size-4" />
              ) : (
                <Trash2 aria-hidden className="size-4" />
              )}
              {busy === kind ? 'Registrando…' : LABELS[kind].action}
            </button>
            {confirming === kind ? (
              <div className="mt-1 flex flex-col gap-2 rounded-card border border-danger/30 bg-danger-soft p-3 text-danger">
                <p>{LABELS[kind].confirm}</p>
                <div className="flex gap-4">
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => void request(kind)}
                  >
                    Sim, solicitar exclusão
                  </button>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => setConfirming(undefined)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
    </div>
  );
}
