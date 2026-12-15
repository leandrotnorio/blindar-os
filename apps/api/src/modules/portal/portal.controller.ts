import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS } from '@blindar/contracts';
import { ATTACHMENT_RULES } from '@blindar/quote-rules';
import { CurrentUser, RequirePermissions } from '../../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import { Client, type ClientInfo } from '../../common/http/client-info';
import { DecisionDto, PrivacyRequestDto, SupportRequestDto, UpdateProfileDto } from './portal.dto';
import { PortalQuoteService } from './portal-quote.service';
import { PortalService } from './portal.service';
import { QuoteRequestService, type IncomingFile } from './quote-request.service';

const limit = (perMinute: number) => Throttle({ geral: { limit: perMinute, ttl: 60_000 } });

@ApiTags('portal do cliente')
@RequirePermissions(PERMISSIONS.PORTAL_ACCESS)
@Controller('portal')
export class PortalController {
  constructor(
    private readonly portal: PortalService,
    private readonly quotes: PortalQuoteService,
    private readonly requests: QuoteRequestService,
  ) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.portal.profile(user);
  }

  @Patch('profile')
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Client() client: ClientInfo,
  ) {
    return this.portal.updateProfile(user, dto, client);
  }

  @Get('quotes')
  listQuotes(@CurrentUser() user: AuthenticatedUser) {
    return this.portal.quotes(user);
  }

  @Get('quotes/:id')
  quote(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.quotes.detail(user, id);
  }

  @limit(5)
  @Post('quotes/:id/decision')
  @HttpCode(200)
  decide(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecisionDto,
    @Client() client: ClientInfo,
  ) {
    return this.quotes.decide(user, id, dto, client);
  }

  /**
   * Nova solicitação de orçamento. Formulário multipart: campo "data" (JSON
   * validado com @blindar/quote-rules) e até 10 arquivos em "files".
   */
  @limit(10)
  @Post('quote-requests')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', ATTACHMENT_RULES.maxFiles, {
      limits: { fileSize: ATTACHMENT_RULES.maxBytes, files: ATTACHMENT_RULES.maxFiles, fields: 5 },
    }),
  )
  createRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body('data') data: string,
    @UploadedFiles() files: IncomingFile[] | undefined,
    @Client() client: ClientInfo,
  ) {
    return this.requests.create(user, data, files ?? [], client);
  }

  @Get('attachments/:id')
  async attachment(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    const file = await this.quotes.attachment(user, id);
    return new StreamableFile(file.stream, {
      type: file.mimeType,
      length: file.size,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    });
  }

  @Get('projects')
  projects(@CurrentUser() user: AuthenticatedUser) {
    return this.portal.projects(user);
  }

  @limit(5)
  @Post('support-requests')
  createSupportRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SupportRequestDto,
    @Client() client: ClientInfo,
  ) {
    return this.portal.createSupportRequest(user, dto, client);
  }

  @limit(3)
  @Post('privacy-requests')
  createPrivacyRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PrivacyRequestDto,
    @Client() client: ClientInfo,
  ) {
    return this.portal.createPrivacyRequest(user, dto, client);
  }
}
