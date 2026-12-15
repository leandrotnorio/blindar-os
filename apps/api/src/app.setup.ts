import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import type { Env } from './config/env';

/**
 * Configuração comum à aplicação real e aos testes E2E, para que os testes
 * exercitem exatamente as mesmas proteções que rodam em produção.
 */
export function configureApp(app: NestExpressApplication, env: Env): void {
  app.useLogger(app.get(Logger));

  if (env.TRUST_PROXY_HOPS > 0) {
    app.set('trust proxy', env.TRUST_PROXY_HOPS);
  }
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cookieParser());

  app.setGlobalPrefix('api');

  // O navegador fala com a API através do proxy do Next.js (mesma origem).
  // O CORS fica restrito ao frontend oficial para qualquer chamada direta.
  app.enableCors({
    origin: [env.WEB_ORIGIN],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  if (env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('BLINDAR OS API')
      .setDescription('API do sistema de gestão e orçamentos da Blindar Vidros')
      .setVersion('0.2.0')
      .addCookieAuth('bo_at')
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }
}
