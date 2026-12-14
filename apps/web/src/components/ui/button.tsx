import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'champagne' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2 rounded-card text-xs font-semibold uppercase tracking-[0.14em] transition-[background-color,color,box-shadow,border-color] duration-300 disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary:
    'bg-azul text-white hover:bg-brand-700 hover:shadow-[0_14px_30px_-14px_rgba(18,61,90,0.7)]',
  secondary: 'border border-grafite text-grafite hover:bg-grafite hover:text-mineral',
  champagne: 'bg-champagne text-grafite hover:shadow-[0_14px_30px_-14px_rgba(198,179,138,0.9)]',
  ghost: 'text-azul hover:bg-brand-50',
  danger: 'border border-danger text-danger hover:bg-danger hover:text-white',
};

const sizes: Record<Size, string> = {
  md: 'min-h-12 px-6',
  sm: 'min-h-10 px-4',
};

interface StyleProps {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

export function buttonClass({ variant = 'primary', size = 'md', block = false }: StyleProps = {}) {
  return cn(base, variants[variant], sizes[size], block && 'w-full');
}

export function Button({
  variant,
  size,
  block,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & StyleProps) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, block }), className)}
      {...props}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  block,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & StyleProps & { children: ReactNode }) {
  return (
    <Link className={cn(buttonClass({ variant, size, block }), className)} {...props}>
      {children}
    </Link>
  );
}
