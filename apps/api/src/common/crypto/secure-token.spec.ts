import { decryptSecret, encryptSecret, generateToken, safeEqual, sha256 } from './secure-token';

const KEY = Buffer.alloc(32, 7).toString('base64');

describe('secure-token', () => {
  it('gera tokens diferentes e longos', () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
  });

  it('o hash é determinístico e não revela o token', () => {
    const token = generateToken();
    expect(sha256(token)).toBe(sha256(token));
    expect(sha256(token)).not.toContain(token);
  });

  it('compara em tempo constante', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });

  it('cifra e decifra segredos', () => {
    const cipher = encryptSecret('JBSWY3DPEHPK3PXP', KEY);
    expect(cipher).not.toContain('JBSWY3DPEHPK3PXP');
    expect(decryptSecret(cipher, KEY)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('recusa segredo adulterado', () => {
    const [version, iv, tag, data] = encryptSecret('segredo', KEY).split('.');
    const adulterado = [version, iv, tag, `${data}AA`].join('.');
    expect(() => decryptSecret(adulterado, KEY)).toThrow();
  });

  it('recusa chave errada', () => {
    const cipher = encryptSecret('segredo', KEY);
    expect(() => decryptSecret(cipher, Buffer.alloc(32, 9).toString('base64'))).toThrow();
  });
});
