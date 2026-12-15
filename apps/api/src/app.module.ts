import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AuthenticationGuard } from './common/auth/authentication.guard';
import { AuthorizationGuard } from './common/auth/authorization.guard';
import { CsrfGuard } from './common/auth/csrf.guard';
import { loggerParams } from './common/logging/logger.config';
import { ENV, Env } from './config/env';
import { AdminModule } from './modules/admin/admin.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { MailModule } from './modules/mail/mail.module';
import { PortalModule } from './modules/portal/portal.module';
import { StorageModule } from './modules/storage/storage.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        LoggerModule.forRoot(loggerParams(env)),
        // Limite geral por IP. Rotas de login, cadastro e senha têm limites mais baixos.
        // Em mais de uma instância da API, o armazenamento passa para o Redis (Etapa 10).
        ThrottlerModule.forRoot([{ name: 'geral', ttl: 60_000, limit: 120 }]),
        PrismaModule,
        AuditModule,
        MailModule,
        StorageModule,
        AuthModule,
        HealthModule,
        PortalModule,
        AdminModule,
      ],
      providers: [
        { provide: ENV, useValue: env },
        // A ordem importa: rate limit → quem é o usuário → CSRF → o que ele pode fazer
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AuthenticationGuard },
        { provide: APP_GUARD, useClass: CsrfGuard },
        { provide: APP_GUARD, useClass: AuthorizationGuard },
      ],
      exports: [ENV],
    };
  }
}
