import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { GetSummaryHandler } from './application/queries/get-summary/get-summary.handler';
import { GetByCategoryHandler } from './application/queries/get-by-category/get-by-category.handler';
import { GetBalanceTrendHandler } from './application/queries/get-balance-trend/get-balance-trend.handler';
import { GetNetWorthHandler } from './application/queries/get-net-worth/get-net-worth.handler';
import { ReportsController } from './interface/reports.controller';

@Module({
  imports: [CqrsModule, WorkspacesModule],
  controllers: [ReportsController],
  providers: [GetSummaryHandler, GetByCategoryHandler, GetBalanceTrendHandler, GetNetWorthHandler],
})
export class ReportsModule {}
