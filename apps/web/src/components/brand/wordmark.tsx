import Image from 'next/image';

/**
 * Logotipo oficial da Blindar Vidros. A arte tem letras prateadas:
 * use sempre sobre fundo escuro (grafite).
 */
export function Logo({
  className = 'h-9 w-auto',
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/blindar-logo.png"
      alt="Blindar Vidros"
      width={900}
      height={309}
      priority={priority}
      className={className}
    />
  );
}

/** Marca em texto, para fundos claros. */
export function Wordmark({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col leading-tight">
      <span className="font-display text-xl font-semibold tracking-tight text-ink">
        Blindar Vidros
      </span>
      {subtitle ? (
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
          {subtitle}
        </span>
      ) : null}
    </div>
  );
}
