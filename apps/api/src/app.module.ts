import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AuthorizationGuard } from './common/auth/authorization.guard';
import { loggerParams } from './common/logging/logger.config';
import { ENV, Env } from './config/env';
import { HealthModule } from './modules/health/health.module';

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        LoggerModule.forRoot(loggerParams(env)),
        // Limite geral por IP. Rotas sensíveis (login, recuperação de senha) recebem
        // limites próprios na Etapa 2, e o armazenamento passa para o Redis.
        ThrottlerModule.forRoot([{ name: 'geral', ttl: 60_000, limit: 120 }]),
        HealthModule,
      ],
      providers: [
        { provide: ENV, useValue: env },
        // A ordem importa: primeiro o rate limit, depois a autorização.
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthorizationGuard },
      ],
      exports: [ENV],
      global: true,
    };
  }
}
