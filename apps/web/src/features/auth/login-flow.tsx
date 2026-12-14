'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import type { LoginNextStep } from '@blindar/contracts';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/card';
import { Field, fieldClass } from '@/components/ui/field';
import { safeRedirect, send } from '@/features/portal/api-client';
import { loginSchema, type LoginForm } from '@/features/portal/schemas';

const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'O código tem 6 números.'),
});
type CodeForm = z.infer<typeof codeSchema>;

type Step = 'credentials' | 'mfa' | 'mfa-setup';

interface MfaSetup {
  qrDataUrl: string;
  secret: string;
}

/**
 * Login em até duas etapas. Clientes entram só com e-mail e senha; a equipe
 * confirma com o código do aplicativo autenticador (e configura o MFA no
 * primeiro acesso).
 */
export function LoginFlow({ next, demo }: { next?: string; demo: boolean }) {
  const [step, setStep] = useState<Step>('credentials');
  const [error, setError] = useState<string>();
  const [setup, setSetup] = useState<MfaSetup>();

  const credentials = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });
  const codeForm = useForm<CodeForm>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });

  function finish(result: LoginNextStep | undefined) {
    if (result?.next === 'DONE') {
      // Só aceita o "next" que combina com a área da pessoa
      const area = result.redirectTo;
      const target = safeRedirect(next, area);
      window.location.assign(target.startsWith(area) ? target : area);
    }
  }

  async function submitCredentials(values: LoginForm) {
    setError(undefined);
    if (demo) {
      window.location.assign('/portal');
      return;
    }
    const response = await send<LoginNextStep>('/auth/login', values);
    if (!response.ok || !response.data) {
      setError(response.message);
      return;
    }
    if (response.data.next === 'MFA') {
      setStep('mfa');
    } else if (response.data.next === 'MFA_SETUP') {
      const started = await send<MfaSetup>('/auth/mfa/setup');
      if (!started.ok || !started.data) {
        setError(started.message);
        return;
      }
      setSetup(started.data);
      setStep('mfa-setup');
    } else {
      finish(response.data);
    }
  }

  async function submitCode(values: CodeForm) {
    setError(undefined);
    const response = await send<LoginNextStep>(
      step === 'mfa-setup' ? '/auth/mfa/confirm' : '/auth/mfa/verify',
      values,
    );
    if (!response.ok) {
      setError(response.message);
      codeForm.reset({ code: '' });
      return;
    }
    finish(response.data);
  }

  if (step === 'credentials') {
    const { register, formState, handleSubmit } = credentials;
    return (
      <form onSubmit={handleSubmit(submitCredentials)} noValidate className="flex flex-col gap-5">
        <Field label="E-mail" htmlFor="email" error={formState.errors.email?.message} required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className={fieldClass}
          />
        </Field>
        <Field label="Senha" htmlFor="password" error={formState.errors.password?.message} required>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            className={fieldClass}
          />
        </Field>
        <Link
          href="/recuperar-senha"
          className="-mt-2 w-fit text-sm text-azul underline-offset-4 hover:underline"
        >
          Esqueci minha senha
        </Link>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <div>
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Entrando…' : 'Entrar'}
          </Button>
        </div>
      </form>
    );
  }

  const { register, formState, handleSubmit } = codeForm;
  return (
    <form onSubmit={handleSubmit(submitCode)} noValidate className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-card border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
        {step === 'mfa' ? (
          <p>Digite o código de 6 números do seu aplicativo autenticador.</p>
        ) : (
          <p>
            Primeiro acesso da equipe: ative a verificação em duas etapas. Abra um aplicativo
            autenticador (Google Authenticator, Microsoft Authenticator ou similar), leia o QR code
            e digite o código gerado.
          </p>
        )}
      </div>

      {step === 'mfa-setup' && setup ? (
        <div className="flex flex-col items-center gap-3">
          {/* QR code gerado pela API (data URL); não passa pelo otimizador de imagens */}
          <img
            src={setup.qrDataUrl}
            alt="QR code para o aplicativo autenticador"
            className="size-48 border border-line-soft bg-white p-2"
          />
          <p className="text-center text-xs text-ink-muted">
            Não consegue ler? Digite esta chave no aplicativo:
            <br />
            <code className="select-all break-all font-mono text-sm text-ink">{setup.secret}</code>
          </p>
        </div>
      ) : null}

      <Field label="Código" htmlFor="code" error={formState.errors.code?.message} required>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          {...register('code')}
          className={`${fieldClass} text-center font-mono text-2xl tracking-[0.5em]`}
        />
      </Field>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting
            ? 'Conferindo…'
            : step === 'mfa-setup'
              ? 'Ativar e entrar'
              : 'Confirmar'}
        </Button>
        <Button variant="ghost" onClick={() => window.location.reload()}>
          Voltar
        </Button>
      </div>
    </form>
  );
}
