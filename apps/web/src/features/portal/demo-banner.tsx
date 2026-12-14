import { FlaskConical, WifiOff } from 'lucide-react';
import type { DataSource } from './types';

/** Avisa quando a tela mostra dados de demonstração ou quando a API não respondeu. */
export function DataSourceNotice({ source }: { source: DataSource }) {
  if (source === 'api') {
    return null;
  }
  if (source === 'demo') {
    return (
      <div className="flex items-start gap-3 rounded-card border border-champagne/60 bg-champagne/15 px-4 py-3 text-sm text-grafite">
        <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0" />
        <p>
          <strong className="font-semibold">Modo de demonstração.</strong> Os orçamentos e valores
          abaixo são fictícios e servem só para revisar as telas. Nada é enviado.
        </p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-card border border-line bg-surface px-4 py-3 text-sm text-ink-muted">
      <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>Não foi possível carregar seus dados agora. Tente novamente em alguns minutos.</p>
    </div>
  );
}
