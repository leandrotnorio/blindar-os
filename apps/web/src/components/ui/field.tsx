import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Aparência padrão dos campos, igual ao site (fonte 16px evita zoom no iPhone). */
export const fieldClass =
  'block w-full min-h-12 rounded-card border border-line bg-surface px-3.5 py-3 text-base text-ink placeholder:text-ink-muted/70 transition-[border-color,box-shadow] focus:border-azul focus:outline-none focus:ring-3 focus:ring-azul/15 aria-[invalid=true]:border-danger disabled:bg-mineral disabled:text-ink-muted';

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const hintId = hint ? `${htmlFor}-dica` : undefined;
  const errorId = error ? `${htmlFor}-erro` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
        {required ? (
          <span className="text-danger" aria-hidden>
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Liga o campo à dica e ao erro para leitores de tela. */
export function describedBy(id: string, hint?: string, error?: string) {
  return (
    [hint && !error ? `${id}-dica` : null, error ? `${id}-erro` : null].filter(Boolean).join(' ') ||
    undefined
  );
}
