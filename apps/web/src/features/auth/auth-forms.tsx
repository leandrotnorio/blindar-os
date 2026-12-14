'use client';

import Link from 'next/link';
import { Field, fieldClass } from '@/components/ui/field';
import { SimpleForm } from '@/features/portal/simple-form';
import {
  loginSchema,
  recoverSchema,
  signupSchema,
  type LoginForm,
  type RecoverForm,
  type SignupForm,
} from '@/features/portal/schemas';

export function LoginFormCard({ demo }: { demo: boolean }) {
  return (
    <SimpleForm<LoginForm>
      schema={loginSchema}
      defaultValues={{ email: '', password: '' }}
      endpoint="/auth/login"
      submitLabel="Entrar"
      successMessage="Login realizado."
      redirectTo="/portal"
      demo={demo}
    >
      {({ register }, error) => (
        <>
          <Field label="E-mail" htmlFor="email" error={error('email')} required>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              aria-invalid={error('email') ? true : undefined}
              className={fieldClass}
            />
          </Field>
          <Field label="Senha" htmlFor="password" error={error('password')} required>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              aria-invalid={error('password') ? true : undefined}
              className={fieldClass}
            />
          </Field>
          <Link
            href="/recuperar-senha"
            className="-mt-2 w-fit text-sm text-azul underline-offset-4 hover:underline"
          >
            Esqueci minha senha
          </Link>
        </>
      )}
    </SimpleForm>
  );
}

export function SignupFormCard({ demo }: { demo: boolean }) {
  return (
    <SimpleForm<SignupForm>
      schema={signupSchema}
      defaultValues={{ name: '', email: '', phone: '', password: '', confirmPassword: '' }}
      endpoint="/auth/register"
      submitLabel="Criar conta"
      successMessage="Conta criada. Enviamos um link de confirmação para o seu e-mail."
      demo={demo}
    >
      {({ register }, error) => (
        <>
          <Field label="Nome completo" htmlFor="name" error={error('name')} required>
            <input
              id="name"
              autoComplete="name"
              {...register('name')}
              aria-invalid={error('name') ? true : undefined}
              className={fieldClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-mail" htmlFor="email" error={error('email')} required>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                aria-invalid={error('email') ? true : undefined}
                className={fieldClass}
              />
            </Field>
            <Field label="Telefone" htmlFor="phone" error={error('phone')} required>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                aria-invalid={error('phone') ? true : undefined}
                className={fieldClass}
              />
            </Field>
          </div>
          <Field
            label="Senha"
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
              aria-invalid={error('password') ? true : undefined}
              className={fieldClass}
            />
          </Field>
          <Field
            label="Confirme a senha"
            htmlFor="confirmPassword"
            error={error('confirmPassword')}
            required
          >
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              aria-invalid={error('confirmPassword') ? true : undefined}
              className={fieldClass}
            />
          </Field>
          <div className="flex flex-col gap-1">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                {...register('acceptPrivacy')}
                className="mt-0.5 size-5 shrink-0 accent-azul"
              />
              <span>
                Li e aceito a{' '}
                <Link href="/privacidade" className="text-azul underline" target="_blank">
                  política de privacidade
                </Link>
                .
              </span>
            </label>
            {error('acceptPrivacy') ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {error('acceptPrivacy')}
              </p>
            ) : null}
          </div>
        </>
      )}
    </SimpleForm>
  );
}

export function RecoverFormCard({ demo }: { demo: boolean }) {
  return (
    <SimpleForm<RecoverForm>
      schema={recoverSchema}
      defaultValues={{ email: '' }}
      endpoint="/auth/password-reset"
      submitLabel="Enviar link"
      successMessage="Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha. O link vale por 30 minutos."
      demo={demo}
    >
      {({ register }, error) => (
        <Field label="E-mail da conta" htmlFor="email" error={error('email')} required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register('email')}
            aria-invalid={error('email') ? true : undefined}
            className={fieldClass}
          />
        </Field>
      )}
    </SimpleForm>
  );
}
