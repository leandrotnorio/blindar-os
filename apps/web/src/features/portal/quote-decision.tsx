'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/card';
import { Field, fieldClass } from '@/components/ui/field';
import { send } from './api-client';

type Mode = 'idle' | 'approve' | 'refuse' | 'done';

/**
 * Aprovação ou recusa da proposta. A API registra a decisão vinculada à versão
 * exata exibida (com IP, data e hash do PDF) e recusa se a versão mudou.
 */
export function QuoteDecision({
  quoteId,
  quoteNumber,
  demo,
}: {
  quoteId: string;
  quoteNumber: string;
  demo: boolean;
}) {
  const [mode, setMode] = useState<Mode>('idle');
  const [accepted, setAccepted] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'danger' | 'info'; text: string }>();

  async function submit(decision: 'APROVADO' | 'RECUSADO') {
    if (decision === 'RECUSADO' && reason.trim().length < 5) {
      setReasonError('Conte em poucas palavras o motivo. Isso nos ajuda a melhorar a proposta.');
      return;
    }
    setReasonError(undefined);

    if (demo) {
      setResult({ tone: 'info', text: 'Modo de demonstração: nenhuma decisão foi registrada.' });
      setMode('done');
      return;
    }

    setSending(true);
    const response = await send(`/portal/quotes/${encodeURIComponent(quoteId)}/decision`, {
      decision,
      acceptedTerms: decision === 'APROVADO' ? accepted : undefined,
      reason: decision === 'RECUSADO' ? reason.trim() : undefined,
    });
    setSending(false);

    if (response.ok) {
      setResult({
        tone: 'success',
        text:
          decision === 'APROVADO'
            ? `Proposta ${quoteNumber} aprovada. Nossa equipe vai entrar em contato para os próximos passos.`
            : 'Recusa registrada. Obrigado pelo retorno.',
      });
      setMode('done');
    } else {
      setResult({ tone: 'danger', text: response.message ?? 'Não foi possível registrar.' });
    }
  }

  if (mode === 'done' && result) {
    return <Notice tone={result.tone}>{result.text}</Notice>;
  }

  return (
    <div className="flex flex-col gap-4">
      {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}

      {mode === 'idle' ? (
        <div className="flex flex-col gap-2">
          <Button block onClick={() => setMode('approve')}>
            <CheckCircle2 aria-hidden className="size-4" /> Aprovar proposta
          </Button>
          <Button block variant="secondary" onClick={() => setMode('refuse')}>
            <XCircle aria-hidden className="size-4" /> Recusar
          </Button>
        </div>
      ) : null}

      {mode === 'approve' ? (
        <div className="flex flex-col gap-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-azul"
            />
            <span>
              Li a proposta {quoteNumber}, conferi as especificações e aceito o valor e as condições
              apresentadas.
            </span>
          </label>
          <Button block disabled={!accepted || sending} onClick={() => void submit('APROVADO')}>
            {sending ? 'Registrando…' : 'Confirmar aprovação'}
          </Button>
          <Button block variant="ghost" onClick={() => setMode('idle')}>
            Voltar
          </Button>
        </div>
      ) : null}

      {mode === 'refuse' ? (
        <div className="flex flex-col gap-4">
          <Field label="Por que você está recusando?" htmlFor="motivo" error={reasonError} required>
            <textarea
              id="motivo"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-invalid={reasonError ? true : undefined}
              className={fieldClass}
              placeholder="Ex.: valor acima do esperado, mudei o projeto…"
            />
          </Field>
          <Button block variant="danger" disabled={sending} onClick={() => void submit('RECUSADO')}>
            {sending ? 'Registrando…' : 'Confirmar recusa'}
          </Button>
          <Button block variant="ghost" onClick={() => setMode('idle')}>
            Voltar
          </Button>
        </div>
      ) : null}
    </div>
  );
}
