import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { GetDailySnapshotsQuery } from '../../application/queries/get-daily-snapshots/get-daily-snapshots.query';
import { GetAccountBalancesQuery } from '../../application/queries/get-account-balances/get-account-balances.query';
import type { DailySnapshotDto, AccountBalanceDto } from '../../application/dto';

@Controller('workspaces/:workspaceId')
@UseGuards(JwtAuthGuard)
export class SnapshotsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('snapshots')
  getDailySnapshots(
    @Param('workspaceId') workspaceId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DailySnapshotDto[]> {
    return this.queryBus.execute(new GetDailySnapshotsQuery(workspaceId, user.id, from, to));
  }

  @Get('accounts/:accountId/balance-history')
  getAccountBalances(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AccountBalanceDto[]> {
    return this.queryBus.execute(
      new GetAccountBalancesQuery(workspaceId, user.id, accountId, from, to),
    );
  }
}
