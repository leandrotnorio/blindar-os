import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Token aleatório seguro para URLs e cookies (32 bytes = 256 bits). */
export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** Hash usado para guardar tokens no banco: quem lê o banco não consegue usá-los. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Comparação em tempo constante, para não vazar informação pelo tempo de resposta. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Código numérico de 6 dígitos, gerado com fonte criptográfica. */
export function generateNumericCode(digits = 6): string {
  return randomInt(0, 10 ** digits)
    .toString()
    .padStart(digits, '0');
}

/**
 * HMAC-SHA256 com segredo do servidor. Usado para guardar códigos curtos:
 * mesmo com acesso ao banco, não dá para testar os 1 milhão de códigos possíveis
 * sem conhecer o segredo.
 */
export function hmacSha256(value: string, secret: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}
