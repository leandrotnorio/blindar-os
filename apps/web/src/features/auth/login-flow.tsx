'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MailCheck } from 'lucide-react';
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

/**
 * Login em até duas etapas. Clientes entram com e-mail e senha; a equipe
 * confirma com um código de 6 números enviado para o e-mail.
 */
export function LoginFlow({ next, demo }: { next?: string; demo: boolean }) {
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();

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
      setEmail(values.email);
      setStep('code');
      return;
    }
    finish(response.data);
  }

  async function submitCode(values: CodeForm) {
    setError(undefined);
    setInfo(undefined);
    const response = await send<LoginNextStep>('/auth/mfa/verify', values);
    if (!response.ok) {
      setError(response.message);
      codeForm.reset({ code: '' });
      return;
    }
    finish(response.data);
  }

  async function resend() {
    setError(undefined);
    const response = await send('/auth/mfa/resend');
    if (response.ok) {
      setInfo('Enviamos um código novo. O anterior deixou de valer.');
      codeForm.reset({ code: '' });
    } else {
      setError(response.message);
    }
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
        <MailCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p>
          Enviamos um código de 6 números para <strong className="break-all">{email}</strong>. Ele
          vale por 10 minutos. Confira também a caixa de spam.
        </p>
      </div>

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
      {info ? <Notice tone="success">{info}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Conferindo…' : 'Confirmar e entrar'}
        </Button>
        <Button variant="ghost" onClick={() => void resend()}>
          Reenviar código
        </Button>
        <Button variant="ghost" onClick={() => window.location.reload()}>
          Voltar
        </Button>
      </div>
    </form>
  );
}
