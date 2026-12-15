import { Module } from '@nestjs/common';
import { AdminRequestsController } from './admin-requests.controller';
import { AdminRequestsService } from './admin-requests.service';

/** Painel administrativo. Cada área do menu entra aqui conforme as etapas avançam. */
@Module({
  controllers: [AdminRequestsController],
  providers: [AdminRequestsService],
})
export class AdminModule {}
