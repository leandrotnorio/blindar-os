import { loadEnv } from './env';

const valido = {
  WEB_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://usuario:segredo@localhost:5432/blindar_os',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'segredo-de-teste-com-mais-de-32-caracteres',
  MFA_ENCRYPTION_KEY: 'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=',
};

describe('loadEnv', () => {
  it('aplica valores padrão quando opcionais estão ausentes', () => {
    const env = loadEnv(valido);
    expect(env.API_PORT).toBe(4000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.TRUST_PROXY_HOPS).toBe(0);
    expect(env.COOKIE_SECURE).toBe(false);
  });

  it('liga cookies seguros por padrão em produção', () => {
    const env = loadEnv({
      ...valido,
      NODE_ENV: 'production',
      APP_URL: 'https://app.exemplo.com',
      SMTP_HOST: 'smtp.exemplo.com',
    });
    expect(env.COOKIE_SECURE).toBe(true);
  });

  it('exige SMTP e https em produção', () => {
    expect(() => loadEnv({ ...valido, NODE_ENV: 'production' })).toThrow(/SMTP_HOST/);
    expect(() => loadEnv({ ...valido, NODE_ENV: 'production' })).toThrow(/APP_URL/);
  });

  it('falha quando uma variável obrigatória está ausente', () => {
    const semBanco: NodeJS.ProcessEnv = { ...valido };
    delete semBanco.DATABASE_URL;
    expect(() => loadEnv(semBanco)).toThrow(/DATABASE_URL/);
  });

  it('recusa segredos fracos', () => {
    expect(() => loadEnv({ ...valido, JWT_ACCESS_SECRET: 'curto' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => loadEnv({ ...valido, MFA_ENCRYPTION_KEY: 'abc' })).toThrow(/MFA_ENCRYPTION_KEY/);
  });

  it('não expõe o valor de um segredo na mensagem de erro', () => {
    const comSegredoInvalido = { ...valido, JWT_ACCESS_SECRET: 'senha-secreta' };
    expect(() => loadEnv(comSegredoInvalido)).toThrow(/JWT_ACCESS_SECRET/);
    try {
      loadEnv(comSegredoInvalido);
    } catch (erro) {
      expect(String(erro)).not.toContain('senha-secreta');
    }
  });
});
