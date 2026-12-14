import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Em desenvolvimento, carrega o .env da raiz do monorepo (os scripts rodam
 * dentro de apps/api). Em produção as variáveis vêm do provedor de hospedagem
 * e nenhum arquivo é lido. Variáveis já definidas no ambiente não são sobrescritas.
 */
export function loadLocalEnvFile(): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  const envFile = resolve(process.cwd(), '../../.env');
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
}
