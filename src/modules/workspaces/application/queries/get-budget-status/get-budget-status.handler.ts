import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetBudgetStatusQuery } from './get-budget-status.query';
import { BudgetStatusDto } from '../../dto/budget-status.dto';

@QueryHandler(GetBudgetStatusQuery)
export class GetBudgetStatusHandler implements IQueryHandler<GetBudgetStatusQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetBudgetStatusQuery): Promise<BudgetStatusDto | null> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const workspace = await this.workspaceRepository.findWorkspaceById(query.workspaceId);
    if (!workspace || workspace.monthlyBudgetCents == null) return null;

    const monthlyBudgetCents = workspace.monthlyBudgetCents;
    const weekendMultiplier = workspace.weekendMultiplier ?? 1.0;

    // Use date from frontend (user's local date) or fall back to UTC today.
    // Transaction dates are stored as DATE-only (@db.Date), so comparisons use
    // Date.UTC midnight boundaries which match what MariaDB stores.
    let year: number, month: number, dayOfMonth: number;
    if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
      const parts = query.date.split('-').map(Number);
      year = parts[0]; month = parts[1] - 1; dayOfMonth = parts[2];
    } else {
      const utcNow = new Date();
      year = utcNow.getUTCFullYear(); month = utcNow.getUTCMonth(); dayOfMonth = utcNow.getUTCDate();
    }
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const monthStart = new Date(Date.UTC(year, month, 1));
    const monthEnd = new Date(Date.UTC(year, month + 1, 1));
    const todayStart = new Date(Date.UTC(year, month, dayOfMonth));
    const todayEnd = new Date(Date.UTC(year, month, dayOfMonth + 1));
    const yesterdayStart = new Date(Date.UTC(year, month, dayOfMonth - 1));

    const [monthResult, todayResult, yesterdayResult] = await Promise.all([
      this.prisma.accountEntry.aggregate({
        _sum: { expenseAmount: true },
        where: {
          transaction: {
            workspaceId: query.workspaceId,
            type: 'EXPENSE',
            isHidden: false,
            deletedAt: null,
            date: { gte: monthStart, lt: monthEnd },
          },
          deletedAt: null,
        },
      }),
      this.prisma.accountEntry.aggregate({
        _sum: { expenseAmount: true },
        where: {
          transaction: {
            workspaceId: query.workspaceId,
            type: 'EXPENSE',
            isHidden: false,
            deletedAt: null,
            date: { gte: todayStart, lt: todayEnd },
          },
          deletedAt: null,
        },
      }),
      this.prisma.accountEntry.aggregate({
        _sum: { expenseAmount: true },
        where: {
          transaction: {
            workspaceId: query.workspaceId,
            type: 'EXPENSE',
            isHidden: false,
            deletedAt: null,
            date: { gte: yesterdayStart, lt: todayStart },
          },
          deletedAt: null,
        },
      }),
    ]);

    const spentThisMonthCents = Math.round(Number(monthResult._sum.expenseAmount ?? 0) * 100);
    const spentTodayCents = Math.round(Number(todayResult._sum.expenseAmount ?? 0) * 100);
    const spentYesterdayCents = Math.round(Number(yesterdayResult._sum.expenseAmount ?? 0) * 100);

    const remainingMonthCents = Math.max(0, monthlyBudgetCents - spentThisMonthCents);

    // Total weighted days for the month (weekdays=1, weekends=weekendMultiplier)
    let totalWeightedDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(Date.UTC(year, month, d)).getUTCDay();
      totalWeightedDays += (dow === 0 || dow === 6) ? weekendMultiplier : 1;
    }
    const baseDailyCents = totalWeightedDays > 0 ? monthlyBudgetCents / totalWeightedDays : 0;
    const todayDow = new Date(Date.UTC(year, month, dayOfMonth)).getUTCDay();
    const todayMultiplier = (todayDow === 0 || todayDow === 6) ? weekendMultiplier : 1;
    const dailyBudgetCents = Math.floor(baseDailyCents * todayMultiplier);

    const yesterdayDow = new Date(Date.UTC(year, month, dayOfMonth - 1)).getUTCDay();
    const yesterdayMultiplier = (yesterdayDow === 0 || yesterdayDow === 6) ? weekendMultiplier : 1;
    const dailyBudgetYesterdayCents = Math.floor(baseDailyCents * yesterdayMultiplier);

    const deltaToday = spentTodayCents - dailyBudgetCents;
    const projectedMonthlyCents = dayOfMonth > 0
      ? Math.round((spentThisMonthCents / dayOfMonth) * daysInMonth)
      : 0;
    const percentUsed = Math.round((spentThisMonthCents / monthlyBudgetCents) * 10000) / 100;

    return {
      monthlyBudgetCents,
      spentThisMonthCents,
      remainingMonthCents,
      dailyBudgetCents,
      spentTodayCents,
      deltaToday,
      spentYesterdayCents,
      deltaYesterday: spentYesterdayCents - dailyBudgetYesterdayCents,
      projectedMonthlyCents,
      percentUsed,
      daysInMonth,
      dayOfMonth,
    };
  }
}
