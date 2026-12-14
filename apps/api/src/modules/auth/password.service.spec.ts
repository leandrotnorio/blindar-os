import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('aceita uma frase longa', () => {
    expect(service.validate('uma frase longa e segura 2026', 'cliente@exemplo.com')).toBeNull();
  });

  it('recusa senha curta, repetida, comum ou com o e-mail', () => {
    expect(service.validate('curta', 'cliente@exemplo.com')).toMatch(/12 caracteres/);
    expect(service.validate('aaaaaaaaaaaaaa', 'cliente@exemplo.com')).toMatch(/repetido/);
    expect(service.validate('password1234', 'cliente@exemplo.com')).toMatch(/comum/);
    expect(service.validate('cliente-2026-segura', 'cliente@exemplo.com')).toMatch(/e-mail/);
  });

  it('gera hash Argon2id e confere a senha', async () => {
    await service.onModuleInit();
    const hash = await service.hash('uma frase longa e segura 2026');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(service.verify(hash, 'uma frase longa e segura 2026')).resolves.toBe(true);
    await expect(service.verify(hash, 'outra senha qualquer!!')).resolves.toBe(false);
    expect(service.needsRehash(hash)).toBe(false);
  });
});
