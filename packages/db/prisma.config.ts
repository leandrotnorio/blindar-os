import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

// Os comandos do Prisma rodam dentro de packages/db, mas o .env fica na raiz do
// monorepo. Com este arquivo, o Prisma não lê .env sozinho: carregamos aqui.
// No CI e em produção as variáveis já vêm do ambiente.
const rootEnv = path.resolve(process.cwd(), '../../.env');
if (process.env.NODE_ENV !== 'production' && existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
  migrations: {
    path: path.join('prisma', 'migrations'),
    seed: 'tsx prisma/seed.ts',
  },
});
