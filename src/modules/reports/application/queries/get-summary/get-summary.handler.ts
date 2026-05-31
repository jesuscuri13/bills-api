import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { SummaryDto } from '../../dto/reports.dto';
import { GetSummaryQuery } from './get-summary.query';

@QueryHandler(GetSummaryQuery)
export class GetSummaryHandler implements IQueryHandler<GetSummaryQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: GetSummaryQuery): Promise<SummaryDto> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    await this.assertCanViewReports(query.userId);

    const from = new Date(query.from);
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);

    const result = await this.prisma.accountEntry.aggregate({
      where: {
        deletedAt: null,
        transaction: {
          workspaceId: query.workspaceId,
          deletedAt: null,
          isHidden: false,
          date: { gte: from, lte: to },
        },
      },
      _sum: { incomeAmount: true, expenseAmount: true },
    });

    const incomeCents = Math.round(Number(result._sum.incomeAmount ?? 0) * 100);
    const expenseCents = Math.round(Number(result._sum.expenseAmount ?? 0) * 100);

    return {
      totalIncomeCents: incomeCents,
      totalExpenseCents: expenseCents,
      netCents: incomeCents - expenseCents,
      from: query.from,
      to: query.to,
    };
  }

  private async assertCanViewReports(userId: string): Promise<void> {
    const sub = await this.prisma.subscription.findFirst({ where: { userId } });
    if (!sub) return;
    const plan = await this.prisma.planConfig.findUnique({ where: { plan: sub.plan } });
    if (plan && !plan.canViewReports) {
      throw new ForbiddenException('Tu plan no permite ver reportes');
    }
  }
}
