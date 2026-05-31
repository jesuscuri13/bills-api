import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { GetSummaryQuery } from '../application/queries/get-summary/get-summary.query';
import { GetByCategoryQuery } from '../application/queries/get-by-category/get-by-category.query';
import { GetBalanceTrendQuery } from '../application/queries/get-balance-trend/get-balance-trend.query';
import type { SummaryDto, CategoryBreakdownDto, BalanceTrendItemDto, NetWorthDto } from '../application/dto/reports.dto';
import { GetNetWorthQuery } from '../application/queries/get-net-worth/get-net-worth.query';

@Controller('workspaces/:workspaceId/reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('summary')
  summary(
    @Param('workspaceId') workspaceId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SummaryDto> {
    return this.queryBus.execute(new GetSummaryQuery(workspaceId, user.id, from, to));
  }

  @Get('by-category')
  byCategory(
    @Param('workspaceId') workspaceId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('type') type: 'INCOME' | 'EXPENSE' = 'EXPENSE',
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CategoryBreakdownDto> {
    return this.queryBus.execute(new GetByCategoryQuery(workspaceId, user.id, from, to, type));
  }

  @Get('balance-trend')
  balanceTrend(
    @Param('workspaceId') workspaceId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BalanceTrendItemDto[]> {
    return this.queryBus.execute(new GetBalanceTrendQuery(workspaceId, user.id, from, to));
  }

  @Get('net-worth')
  netWorth(
    @Param('workspaceId') workspaceId: string,
    @Query('baseCurrency') baseCurrency = 'USD',
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NetWorthDto> {
    return this.queryBus.execute(new GetNetWorthQuery(workspaceId, user.id, baseCurrency));
  }
}
