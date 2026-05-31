import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { CategoryBreakdownDto } from '../../dto/reports.dto';
import { GetByCategoryQuery } from './get-by-category.query';

@QueryHandler(GetByCategoryQuery)
export class GetByCategoryHandler implements IQueryHandler<GetByCategoryQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: GetByCategoryQuery): Promise<CategoryBreakdownDto> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    await this.assertCanViewReports(query.userId);

    const from = new Date(query.from);
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);

    const amountField = query.type === 'INCOME' ? 'incomeAmount' : 'expenseAmount';

    const entries = await this.prisma.accountEntry.findMany({
      where: {
        deletedAt: null,
        transaction: {
          workspaceId: query.workspaceId,
          type: query.type,
          deletedAt: null,
          date: { gte: from, lte: to },
        },
      },
      include: {
        transaction: { include: { category: true } },
      },
    });

    const grouped = new Map<string, { name: string; cents: number; categoryId: string | null }>();

    for (const entry of entries) {
      const amount = Math.round(Number(entry[amountField] ?? 0) * 100);
      if (amount === 0) continue;
      const cat = entry.transaction.category;
      const key = cat?.id ?? '__none__';
      const existing = grouped.get(key);
      if (existing) {
        existing.cents += amount;
      } else {
        grouped.set(key, {
          categoryId: cat?.id ?? null,
          name: cat?.name ?? 'Sin categoría',
          cents: amount,
        });
      }
    }

    const totalCents = Array.from(grouped.values()).reduce((s, i) => s + i.cents, 0);
    const items = Array.from(grouped.values())
      .sort((a, b) => b.cents - a.cents)
      .map((item) => ({
        categoryId: item.categoryId,
        categoryName: item.name,
        totalCents: item.cents,
        percentage: totalCents > 0 ? Math.round((item.cents / totalCents) * 10000) / 100 : 0,
      }));

    return { type: query.type, totalCents, items };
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
