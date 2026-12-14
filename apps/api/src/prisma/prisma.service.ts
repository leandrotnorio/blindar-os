import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@blindar/db';

/**
 * Cliente do banco. A conexão abre na primeira consulta, para que rotas que não
 * usam o banco (como /health) funcionem mesmo com o banco fora do ar.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
