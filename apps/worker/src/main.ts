import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Worker, type Job } from 'bullmq';
import pino from 'pino';
import { z } from 'zod';

// Em desenvolvimento, lê o .env da raiz do monorepo; em produção as variáveis vêm do provedor.
const localEnvFile = resolve(process.cwd(), '../../.env');
if (process.env.NODE_ENV !== 'production' && existsSync(localEnvFile)) {
  process.loadEnvFile(localEnvFile);
}

const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    REDIS_URL: z.string().url(),
  })
  .parse(process.env);

const logger = pino({
  level: env.LOG_LEVEL,
  redact: { paths: ['*.password', '*.token', '*.email'], censor: '[mascarado]' },
  ...(env.NODE_ENV === 'development' ? { transport: { target: 'pino-pretty' } } : {}),
});

/** Filas do sistema. Os processadores são adicionados nas etapas 2 (e-mail) e 7 (PDF). */
export const QUEUES = {
  DOCUMENTS: 'documents',
  EMAILS: 'emails',
} as const;

type Processor = (job: Job) => Promise<unknown>;

const processors: Record<string, Record<string, Processor>> = {
  [QUEUES.DOCUMENTS]: {},
  [QUEUES.EMAILS]: {},
};

const redisUrl = new URL(env.REDIS_URL);
const connection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port || 6379),
  ...(redisUrl.password ? { password: decodeURIComponent(redisUrl.password) } : {}),
  ...(redisUrl.protocol === 'rediss:' ? { tls: {} } : {}),
  maxRetriesPerRequest: null,
};

const workers = Object.entries(processors).map(
  ([queue, handlers]) =>
    new Worker(
      queue,
      async (job) => {
        const handler = handlers[job.name];
        if (!handler) {
          // Job desconhecido falha de forma visível, em vez de ser descartado em silêncio
          throw new Error(`Nenhum processador para "${job.name}" na fila "${queue}".`);
        }
        return handler(job);
      },
      { connection },
    ),
);

for (const worker of workers) {
  worker.on('failed', (job, error) => {
    logger.error(
      { queue: worker.name, jobId: job?.id, jobName: job?.name, err: error },
      'Job falhou',
    );
  });
  worker.on('error', (error) => {
    logger.error({ queue: worker.name, err: error }, 'Erro no worker');
  });
}

logger.info({ queues: Object.keys(processors) }, 'Worker iniciado');

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) {
    logger.warn('Encerramento já está em andamento');
    return;
  }

  shuttingDown = true;
  logger.info({ signal }, 'Encerrando workers...');

  try {
    await Promise.all(workers.map((worker) => worker.close()));
    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, 'Erro ao encerrar worker');
    process.exit(1);
  }
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Promise rejeitada sem tratamento');
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Erro não tratado');
  process.exit(1);
});
