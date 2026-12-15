import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@blindar/contracts';
import { CurrentUser, RequirePermissions } from '../../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import { Client, type ClientInfo } from '../../common/http/client-info';
import { UpdateProfileDto } from './portal.dto';
import { PortalService } from './portal.service';

@ApiTags('portal do cliente')
@RequirePermissions(PERMISSIONS.PORTAL_ACCESS)
@Controller('portal')
export class PortalController {
  constructor(private readonly portal: PortalService) {}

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
  quotes(@CurrentUser() user: AuthenticatedUser) {
    return this.portal.quotes(user);
  }

  @Get('projects')
  projects(@CurrentUser() user: AuthenticatedUser) {
    return this.portal.projects(user);
  }
}
