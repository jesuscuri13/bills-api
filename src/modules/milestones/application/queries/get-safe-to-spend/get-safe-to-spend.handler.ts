import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetSafeToSpendQuery } from './get-safe-to-spend.query';
import type { SafeToSpendDto } from '../../dto';

@QueryHandler(GetSafeToSpendQuery)
export class GetSafeToSpendHandler implements IQueryHandler<GetSafeToSpendQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IMilestoneRepository') private readonly milestoneRepository: IMilestoneRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetSafeToSpendQuery): Promise<SafeToSpendDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(query.workspaceId, query.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const workspace = await this.prisma.workspace.findUnique({ where: { id: query.workspaceId } });
    if (!workspace) throw new ForbiddenException('Workspace no encontrado');

    const weekendMultiplier = Number(workspace.weekendMultiplier ?? 1.0);

    // Sum all active account balances (default currency only for now)
    const accounts = await this.prisma.account.findMany({
      where: { workspaceId: query.workspaceId, deletedAt: null, isActive: true },
    });
    const currentBalanceCents = accounts.reduce((sum, a) => sum + Math.round(Number(a.currentBalance) * 100), 0);

    // Unpaid milestones for current month — use UTC date (milestones use DATE-only storage)
    const utcNow = new Date();
    const year = utcNow.getUTCFullYear();
    const utcMonth = utcNow.getUTCMonth();
    const utcDay = utcNow.getUTCDate();
    const pendingMilestones = await this.milestoneRepository.findPendingForMonth(query.workspaceId, year, utcMonth + 1);
    const pendingMilestonesCents = pendingMilestones.reduce((sum, m) => sum + m.amountCents, 0);

    const availableBalanceCents = Math.max(0, currentBalanceCents - pendingMilestonesCents);

    // Remaining days in month with lifestyle weighting
    const lastDay = new Date(Date.UTC(year, utcMonth + 1, 0)).getUTCDate();
    const remainingDays = lastDay - utcDay + 1;

    let weightedRemainingDays = 0;
    for (let d = utcDay; d <= lastDay; d++) {
      const date = new Date(Date.UTC(year, utcMonth, d));
      const dayOfWeek = date.getUTCDay(); // 0=Sun, 6=Sat
      weightedRemainingDays += (dayOfWeek === 0 || dayOfWeek === 6) ? weekendMultiplier : 1;
    }

    const dailyAllowanceCents = weightedRemainingDays > 0
      ? Math.floor(availableBalanceCents / weightedRemainingDays)
      : 0;

    return {
      dailyAllowanceCents,
      currentBalanceCents,
      pendingMilestonesCents,
      availableBalanceCents,
      remainingDays,
      weightedRemainingDays: Math.round(weightedRemainingDays * 100) / 100,
      baseCurrency: workspace.defaultCurrency,
    };
  }
}
