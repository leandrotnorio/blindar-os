import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';
import { ENV, type Env } from '../../config/env';

/**
 * Armazenamento privado de anexos em disco. As chaves são geradas pelo servidor
 * (nunca vêm do cliente) e o download só acontece pela API, depois de conferir
 * quem pede. Em produção com várias instâncias, troca-se esta classe por uma
 * implementação S3 com a mesma interface.
 */
@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(@Inject(ENV) env: Env) {
    this.root = resolve(env.STORAGE_DIR ?? resolve(process.cwd(), '../../.storage'));
  }

  private pathFor(key: string): string {
    const full = resolve(this.root, key);
    // Defesa extra: nenhuma chave pode sair da pasta de anexos
    if (!full.startsWith(this.root + sep)) {
      throw new Error('Chave de armazenamento inválida.');
    }
    return full;
  }

  async put(key: string, content: Buffer): Promise<void> {
    const path = this.pathFor(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, { flag: 'wx' });
  }

  async read(key: string): Promise<{ stream: Readable; size: number }> {
    const path = this.pathFor(key);
    try {
      const info = await stat(path);
      return { stream: createReadStream(path), size: info.size };
    } catch (error) {
      // O registro existe no banco, mas o arquivo sumiu do disco
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Arquivo não encontrado.');
      }
      throw error;
    }
  }
}
