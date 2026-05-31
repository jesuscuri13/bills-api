import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { AdminGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { GetAuditLogsQuery } from '../../application/queries/get-audit-logs/get-audit-logs.query';
import type { AuditLogDto } from '../../application/dto';

@UseGuards(JwtAuthGuard)
@Controller()
export class AuditLogController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('workspaces/:workspaceId/audit-logs')
  getWorkspaceLogs(
    @Param('workspaceId') workspaceId: string,
    @Query('limit') limit: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AuditLogDto[]> {
    return this.queryBus.execute(
      new GetAuditLogsQuery(user.id, workspaceId, limit ? parseInt(limit, 10) : undefined),
    );
  }

  @Get('admin/audit-logs')
  @UseGuards(AdminGuard)
  getGlobalLogs(
    @Query('limit') limit: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AuditLogDto[]> {
    return this.queryBus.execute(
      new GetAuditLogsQuery(user.id, undefined, limit ? parseInt(limit, 10) : undefined),
    );
  }
}
