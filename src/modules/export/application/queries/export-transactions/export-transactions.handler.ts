import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { ExportTransactionsQuery } from './export-transactions.query';

@QueryHandler(ExportTransactionsQuery)
export class ExportTransactionsHandler implements IQueryHandler<ExportTransactionsQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: ExportTransactionsQuery): Promise<string> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const sub = await this.prisma.subscription.findFirst({ where: { userId: query.userId } });
    if (sub) {
      const plan = await this.prisma.planConfig.findUnique({ where: { plan: sub.plan } });
      if (plan && !plan.canExportData) {
        throw new ForbiddenException('Tu plan no permite exportar datos');
      }
    }

    const from = new Date(query.from);
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);

    const transactions = await this.prisma.transaction.findMany({
      where: {
        workspaceId: query.workspaceId,
        deletedAt: null,
        date: { gte: from, lte: to },
      },
      include: {
        category: true,
        contact: true,
        accountEntries: { where: { deletedAt: null } },
      },
      orderBy: { date: 'asc' },
    });

    const rows: string[] = [
      ['fecha', 'tipo', 'descripcion', 'categoria', 'contacto', 'ingreso', 'egreso', 'id'].join(','),
    ];

    for (const tx of transactions) {
      const income = tx.accountEntries.reduce(
        (s, e) => s + Math.round(Number(e.incomeAmount ?? 0) * 100), 0,
      );
      const expense = tx.accountEntries.reduce(
        (s, e) => s + Math.round(Number(e.expenseAmount ?? 0) * 100), 0,
      );
      rows.push([
        tx.date.toISOString().split('T')[0],
        tx.type,
        `"${tx.description.replace(/"/g, '""')}"`,
        tx.category?.name ?? '',
        tx.contact?.name ?? '',
        income > 0 ? (income / 100).toFixed(2) : '',
        expense > 0 ? (expense / 100).toFixed(2) : '',
        tx.id,
      ].join(','));
    }

    return rows.join('\n');
  }
}
