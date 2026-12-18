import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { loadEnv } from './config/env';
import { loadLocalEnvFile } from './config/load-local-env';

async function bootstrap(): Promise<void> {
  loadLocalEnvFile();
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(env), {
    bufferLogs: true,
  });
  configureApp(app, env);
  await app.listen(env.API_PORT);
  app.get(Logger).log(`API rodando em http://localhost:${env.API_PORT}/api`);
}

void bootstrap().catch((err: unknown) => {
  console.error('Erro ao inicializar a aplicação:', err);
  process.exit(1);
});
