'use client';

import { useState, type ReactNode } from 'react';
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/card';
import { send } from './api-client';

/**
 * Formulário curto do portal: valida com Zod no navegador, envia para a API
 * e mostra o resultado. A API valida tudo de novo.
 */
export function SimpleForm<T extends FieldValues>({
  schema,
  defaultValues,
  endpoint,
  method = 'POST',
  submitLabel,
  successMessage,
  demo,
  redirectTo,
  toPayload,
  children,
}: {
  schema: z.ZodType<T, z.ZodTypeDef, T>;
  defaultValues: DefaultValues<T>;
  endpoint: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  submitLabel: string;
  successMessage: string;
  demo: boolean;
  /** Para onde ir após sucesso (também usado no modo de demonstração). */
  redirectTo?: string;
  /** Monta o corpo enviado à API (ex.: sem o campo de confirmação de senha). */
  toPayload?: (values: T) => Record<string, unknown>;
  children: (form: UseFormReturn<T>, error: (name: Path<T>) => string | undefined) => ReactNode;
}) {
  const form = useForm<T>({ resolver: zodResolver(schema), defaultValues, mode: 'onTouched' });
  const [result, setResult] = useState<{ tone: 'success' | 'danger' | 'info'; text: string }>();

  const error = (name: Path<T>) => {
    const message = form.getFieldState(name, form.formState).error?.message;
    return typeof message === 'string' ? message : undefined;
  };

  async function onSubmit(values: T) {
    if (demo && redirectTo) {
      window.location.assign(redirectTo);
      return;
    }
    if (demo) {
      setResult({
        tone: 'info',
        text: 'Modo de demonstração: os dados estão corretos, mas nada foi enviado.',
      });
      return;
    }
    const response = await send(endpoint, toPayload ? toPayload(values) : values, method);
    if (response.ok && redirectTo) {
      window.location.assign(redirectTo);
      return;
    }
    setResult(
      response.ok
        ? { tone: 'success', text: successMessage }
        : { tone: 'danger', text: response.message ?? 'Não foi possível enviar.' },
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {children(form, error)}
      {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
      <div>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Enviando…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
