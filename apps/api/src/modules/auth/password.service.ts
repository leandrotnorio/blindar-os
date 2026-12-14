import { Injectable, OnModuleInit } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PASSWORD_POLICY } from '@blindar/contracts';
import { generateToken } from '../../common/crypto/secure-token';

/**
 * Argon2id com os parâmetros mínimos recomendados pela OWASP
 * (19 MiB de memória, 2 iterações, 1 linha de execução).
 */
const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordService implements OnModuleInit {
  /** Hash de referência para gastar o mesmo tempo quando o e-mail não existe. */
  private dummyHash = '';

  async onModuleInit(): Promise<void> {
    this.dummyHash = await argon2.hash(generateToken(), ARGON2_OPTIONS);
  }

  hash(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  /** Simula a verificação para que o tempo de resposta não revele se o e-mail existe. */
  async verifyDummy(password: string): Promise<void> {
    await this.verify(this.dummyHash, password);
  }

  needsRehash(hash: string): boolean {
    return argon2.needsRehash(hash, ARGON2_OPTIONS);
  }

  /** Regras de senha. Retorna a mensagem de erro, ou null se a senha é aceitável. */
  validate(password: string, email: string): string | null {
    if (password.length < PASSWORD_POLICY.minLength) {
      return `A senha precisa ter pelo menos ${PASSWORD_POLICY.minLength} caracteres.`;
    }
    if (password.length > PASSWORD_POLICY.maxLength) {
      return `A senha pode ter no máximo ${PASSWORD_POLICY.maxLength} caracteres.`;
    }
    const lower = password.toLowerCase();
    const emailName = email.split('@')[0]?.toLowerCase() ?? '';
    if (lower === email.toLowerCase() || (emailName.length >= 4 && lower.includes(emailName))) {
      return 'A senha não pode conter o seu e-mail.';
    }
    if (/^(.)\1+$/.test(password)) {
      return 'A senha não pode ser um único caractere repetido.';
    }
    if (COMMON_PASSWORDS.has(lower)) {
      return 'Esta senha é muito comum. Escolha outra.';
    }
    return null;
  }
}

/** Senhas comuns com 12+ caracteres. A checagem contra vazamentos públicos entra na Etapa 9. */
const COMMON_PASSWORDS = new Set([
  '123456789012',
  '1234567890123',
  'qwertyuiopas',
  'senha1234567',
  'senhasenha12',
  'password1234',
  'passwordpassword',
  'blindarvidros',
  'blindarvidros123',
  'iloveyou1234',
  'abcdefghijkl',
  'abc123456789',
]);
