import { Module } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { PortalQuoteService } from './portal-quote.service';
import { PortalService } from './portal.service';
import { QuoteRequestService } from './quote-request.service';

@Module({
  controllers: [PortalController],
  providers: [PortalService, PortalQuoteService, QuoteRequestService],
})
export class PortalModule {}
