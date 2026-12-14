'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { QuoteStatus } from '@blindar/contracts';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/card';
import { describedBy, Field, fieldClass } from '@/components/ui/field';
import { send } from '@/features/portal/api-client';
import { cn } from '@/lib/cn';

interface NextStatus {
  status: QuoteStatus;
  label: string;
  noteRequired: boolean;
}

/**
 * Mudança de estado da solicitação. Envia o estado que a pessoa está vendo:
 * se alguém da equipe mudou antes, a API recusa e pede para atualizar.
 */
export function StatusChange({
  quoteId,
  current,
  options,
}: {
  quoteId: string;
  current: QuoteStatus;
  options: NextStatus[];
}) {
  const router = useRouter();
  const [target, setTarget] = useState<QuoteStatus | ''>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; text: string }>();
  const [sending, setSending] = useState(false);

  const chosen = options.find((option) => option.status === target);
  const toClient = chosen?.noteRequired === true;

  async function submit() {
    if (!chosen) {
      setError('Escolha o novo estado.');
      return;
    }
    if (toClient && note.trim().length < 10) {
      setError(
        chosen.status === 'CANCELADO'
          ? 'Escreva o motivo do cancelamento (pelo menos 10 caracteres).'
          : 'Escreva o que o cliente precisa informar (pelo menos 10 caracteres).',
      );
      return;
    }
    setError(undefined);
    setSending(true);
    const response = await send<{ statusLabel: string }>(
      `/admin/quote-requests/${quoteId}/status`,
      { from: current, to: chosen.status, note: note.trim() || undefined },
      'PATCH',
    );
    setSending(false);
    if (!response.ok) {
      setResult({ tone: 'danger', text: response.message ?? 'Não foi possível alterar.' });
      return;
    }
    setResult({
      tone: 'success',
      text: `Estado alterado para "${response.data?.statusLabel ?? chosen.label}".${toClient ? ' O cliente foi avisado por e-mail.' : ''}`,
    });
    setTarget('');
    setNote('');
    router.refresh();
  }

  if (options.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        Nesta fase, o andamento segue pelo orçamento (composição de custos e proposta).
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-ink">Mover para</legend>
        {options.map((option) => (
          <label
            key={option.status}
            className={cn(
              'flex min-h-11 cursor-pointer items-center gap-3 rounded-card border px-3 text-sm',
              target === option.status ? 'border-azul bg-brand-50' : 'border-line',
            )}
          >
            <input
              type="radio"
              name="novo-estado"
              value={option.status}
              checked={target === option.status}
              onChange={() => {
                setTarget(option.status);
                setResult(undefined);
              }}
              className="size-4 accent-azul"
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      {chosen ? (
        <Field
          label={toClient ? 'Mensagem para o cliente' : 'Nota interna (opcional)'}
          htmlFor="nota-estado"
          hint={
            toClient
              ? 'O cliente recebe este texto por e-mail e no portal.'
              : 'Fica só no histórico da equipe.'
          }
          error={error}
          required={toClient}
        >
          <textarea
            id="nota-estado"
            rows={4}
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy('nota-estado', 'dica', error)}
            className={cn(fieldClass, 'min-h-28 resize-y')}
          />
        </Field>
      ) : error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      <Button onClick={submit} disabled={sending || !chosen} block>
        {sending ? 'Salvando…' : 'Confirmar mudança'}
      </Button>

      {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
    </div>
  );
}
