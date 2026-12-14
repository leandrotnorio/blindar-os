import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PERMISSIONS } from '@blindar/contracts';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { RequirePermissions } from '../src/common/auth/auth.decorators';
import { loadEnv } from '../src/config/env';

/** Rotas criadas só para o teste, para provar a regra "nega por padrão". */
@Controller('teste')
class RotasDeTesteController {
  @Get('sem-politica')
  semPolitica() {
    return { vazou: true };
  }

  @RequirePermissions(PERMISSIONS.QUOTE_READ)
  @Get('protegida')
  protegida() {
    return { vazou: true };
  }
}

@Module({ controllers: [RotasDeTesteController] })
class RotasDeTesteModule {}

describe('API (E2E)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const env = loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      WEB_ORIGIN: 'http://localhost:3000',
      DATABASE_URL: 'postgresql://teste:teste@localhost:5432/teste',
      REDIS_URL: 'redis://localhost:6379',
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forRoot(env), RotasDeTesteModule],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
    configureApp(app, env);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health responde ok sem autenticação', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('aplica cabeçalhos de segurança e esconde a tecnologia do servidor', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('nega rota que não declarou política de acesso', async () => {
    const res = await request(app.getHttpServer()).get('/api/teste/sem-politica').expect(403);
    expect(res.body.vazou).toBeUndefined();
  });

  it('exige autenticação em rota protegida', async () => {
    await request(app.getHttpServer()).get('/api/teste/protegida').expect(401);
  });

  it('não libera CORS para origem desconhecida', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'https://site-malicioso.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
