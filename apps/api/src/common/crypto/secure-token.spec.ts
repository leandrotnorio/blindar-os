import { generateNumericCode, generateToken, hmacSha256, safeEqual, sha256 } from './secure-token';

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

  it('gera códigos de 6 dígitos, inclusive com zeros à esquerda', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(generateNumericCode()).toMatch(/^\d{6}$/);
    }
  });

  it('o HMAC depende do segredo', () => {
    expect(hmacSha256('123456', 'segredo-a')).toBe(hmacSha256('123456', 'segredo-a'));
    expect(hmacSha256('123456', 'segredo-a')).not.toBe(hmacSha256('123456', 'segredo-b'));
  });
});
