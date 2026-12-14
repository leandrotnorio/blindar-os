import { loadEnv } from './env';

const valido = {
  WEB_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://usuario:segredo@localhost:5432/blindar_os',
  REDIS_URL: 'redis://localhost:6379',
};

describe('loadEnv', () => {
  it('aplica valores padrão quando opcionais estão ausentes', () => {
    const env = loadEnv(valido);
    expect(env.API_PORT).toBe(4000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.TRUST_PROXY_HOPS).toBe(0);
  });

  it('falha quando uma variável obrigatória está ausente', () => {
    const semBanco: NodeJS.ProcessEnv = { ...valido };
    delete semBanco.DATABASE_URL;
    expect(() => loadEnv(semBanco)).toThrow(/DATABASE_URL/);
  });

  it('não expõe o valor de um segredo na mensagem de erro', () => {
    const comPortaInvalida = { ...valido, API_PORT: 'senha-super-secreta' };
    expect(() => loadEnv(comPortaInvalida)).toThrow(/API_PORT/);
    try {
      loadEnv(comPortaInvalida);
    } catch (erro) {
      expect(String(erro)).not.toContain('senha-super-secreta');
    }
  });
});
