import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { BalanceTrendItemDto } from '../../dto/reports.dto';
import { GetBalanceTrendQuery } from './get-balance-trend.query';

@QueryHandler(GetBalanceTrendQuery)
export class GetBalanceTrendHandler implements IQueryHandler<GetBalanceTrendQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: GetBalanceTrendQuery): Promise<BalanceTrendItemDto[]> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    await this.assertCanViewReports(query.userId);

    const snapshots = await this.prisma.dailySnapshot.findMany({
      where: {
        workspaceId: query.workspaceId,
        date: { gte: new Date(query.from), lte: new Date(query.to) },
      },
      orderBy: { date: 'asc' },
    });

    return snapshots.map((s) => ({
      date: s.date.toISOString().split('T')[0],
      totalBalanceCents: Number(s.totalBalance),
    }));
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
