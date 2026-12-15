import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@blindar/contracts';
import { CurrentUser, RequirePermissions } from '../../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import { Client, type ClientInfo } from '../../common/http/client-info';
import { ChangeStatusDto, ListRequestsQueryDto } from './admin-requests.dto';
import { AdminRequestsService } from './admin-requests.service';

/**
 * Caixa de solicitações do painel. Só perfis internos têm estas permissões;
 * contas de cliente recebem 403 em todas as rotas.
 */
@ApiTags('painel: solicitações')
@RequirePermissions(PERMISSIONS.QUOTE_REQUEST_READ)
@Controller('admin/quote-requests')
export class AdminRequestsController {
  constructor(private readonly requests: AdminRequestsService) {}

  @Get()
  list(@Query() query: ListRequestsQueryDto) {
    return this.requests.list(query);
  }

  @Get('summary')
  summary() {
    return this.requests.summary();
  }

  @Get(':id')
  detail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Client() client: ClientInfo,
  ) {
    return this.requests.detail(user, id, client);
  }

  @RequirePermissions(PERMISSIONS.QUOTE_REQUEST_READ, PERMISSIONS.QUOTE_REQUEST_MANAGE)
  @Patch(':id/status')
  @HttpCode(200)
  changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
    @Client() client: ClientInfo,
  ) {
    return this.requests.changeStatus(user, id, dto, client);
  }

  @RequirePermissions(PERMISSIONS.QUOTE_REQUEST_READ, PERMISSIONS.ATTACHMENT_READ)
  @Get(':id/attachments/:attachmentId')
  async attachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @Client() client: ClientInfo,
  ) {
    const file = await this.requests.attachment(user, id, attachmentId, client);
    return new StreamableFile(file.stream, {
      type: file.mimeType,
      length: file.size,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    });
  }
}
