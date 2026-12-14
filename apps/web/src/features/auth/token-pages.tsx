'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Field, fieldClass } from '@/components/ui/field';
import { SimpleForm } from '@/features/portal/simple-form';
import { send } from '@/features/portal/api-client';
import { resetPasswordSchema, type ResetPasswordForm } from '@/features/portal/schemas';

/** Confirma o e-mail assim que a página abre (o link é de uso único). */
export function VerifyEmail({ token }: { token?: string }) {
  const started = useRef(false);
  const [state, setState] = useState<{ ok: boolean; message: string }>();

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;
    if (!token) {
      setState({
        ok: false,
        message: 'Link incompleto. Abra o link exatamente como chegou no e-mail.',
      });
      return;
    }
    void send<{ message: string }>('/auth/verify-email', { token }).then((response) =>
      setState({
        ok: response.ok,
        message: response.ok
          ? 'E-mail confirmado. Você já pode entrar.'
          : (response.message ?? 'Link inválido.'),
      }),
    );
  }, [token]);

  if (!state) {
    return <p className="text-sm text-ink-muted">Confirmando seu e-mail…</p>;
  }
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="flex items-start gap-3 text-[15px]">
        {state.ok ? (
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
        ) : (
          <XCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
        )}
        {state.message}
      </p>
      <ButtonLink href={state.ok ? '/entrar' : '/cadastro'}>
        {state.ok ? 'Entrar' : 'Voltar ao cadastro'}
      </ButtonLink>
    </div>
  );
}

export function ResetPassword({ token }: { token?: string }) {
  if (!token) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-[15px]">Link incompleto. Peça um novo link de recuperação.</p>
        <ButtonLink href="/recuperar-senha">Pedir novo link</ButtonLink>
      </div>
    );
  }
  return (
    <SimpleForm<ResetPasswordForm>
      schema={resetPasswordSchema}
      defaultValues={{ token, password: '', confirmPassword: '' }}
      endpoint="/auth/password-reset/confirm"
      submitLabel="Salvar nova senha"
      successMessage="Senha alterada. Todas as sessões abertas foram encerradas. Entre com a nova senha."
      demo={false}
      toPayload={({ token: value, password }) => ({ token: value, password })}
    >
      {({ register }, error) => (
        <>
          <input type="hidden" {...register('token')} />
          <Field
            label="Nova senha"
            htmlFor="password"
            error={error('password')}
            hint="Pelo menos 12 caracteres. Uma frase fácil de lembrar funciona bem."
            required
          >
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              className={fieldClass}
            />
          </Field>
          <Field
            label="Confirme a nova senha"
            htmlFor="confirmPassword"
            error={error('confirmPassword')}
            required
          >
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              className={fieldClass}
            />
          </Field>
        </>
      )}
    </SimpleForm>
  );
}
