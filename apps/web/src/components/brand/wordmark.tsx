/**
 * Marca provisória em texto. Será trocada pelo logotipo oficial (SVG) da Blindar Vidros
 * assim que o arquivo for entregue.
 */
export function Wordmark({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex flex-col leading-tight">
      <span className="text-base font-semibold tracking-tight text-ink">Blindar Vidros</span>
      {subtitle ? <span className="text-xs text-ink-muted">{subtitle}</span> : null}
    </div>
  );
}
