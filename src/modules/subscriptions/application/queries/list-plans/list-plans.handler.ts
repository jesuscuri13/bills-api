import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ListPlansQuery } from './list-plans.query';
import { PlanConfigDto } from '../../dto';
import { PrismaService } from '@common/infrastructure/prisma';

@QueryHandler(ListPlansQuery)
export class ListPlansHandler implements IQueryHandler<ListPlansQuery> {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  async execute(): Promise<PlanConfigDto[]> {
    const plans = await this.prisma.planConfig.findMany({
      orderBy: { plan: 'asc' },
    });

    return plans.map((plan) => {
      const dto = new PlanConfigDto();
      dto.plan = plan.plan;
      dto.displayName = plan.displayName;
      dto.monthlyPriceCents = plan.monthlyPriceCents;
      dto.yearlyPriceCents = plan.yearlyPriceCents;
      dto.maxWorkspaces = plan.maxWorkspaces;
      dto.maxMembersPerWorkspace = plan.maxMembersPerWorkspace;
      dto.maxAccountsPerWorkspace = plan.maxAccountsPerWorkspace;
      dto.historyMonths = plan.historyMonths;
      dto.canExportData = plan.canExportData;
      dto.canUseRecurring = plan.canUseRecurring;
      dto.canInviteMembers = plan.canInviteMembers;
      dto.canViewReports = plan.canViewReports;
      dto.canManageContacts = plan.canManageContacts;
      return dto;
    });
  }
}
