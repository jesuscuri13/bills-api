import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import { generateId } from '@common/utils/id-generator';

@Injectable()
export class SnapshotService {
  constructor(private readonly prisma: PrismaService) {}

  async refreshForWorkspace(workspaceId: string, date: Date): Promise<void> {
    const dateOnly = new Date(date);
    dateOnly.setUTCHours(0, 0, 0, 0);

    // Load all active accounts
    const accounts = await this.prisma.account.findMany({
      where: { workspaceId, isActive: true, deletedAt: null },
    });

    if (accounts.length === 0) return;

    // Upsert per-account balance snapshots
    for (const account of accounts) {
      await this.prisma.accountBalance.upsert({
        where: { accountId_date: { accountId: account.id, date: dateOnly } },
        create: {
          id: generateId(),
          accountId: account.id,
          date: dateOnly,
          balance: account.currentBalance,
        },
        update: { balance: account.currentBalance },
      });
    }

    // Sum all current balances
    const totalBalance = accounts.reduce(
      (sum, acc) => sum + Number(acc.currentBalance),
      0,
    );

    // Find previous day's snapshot for diff
    const prev = await this.prisma.dailySnapshot.findFirst({
      where: { workspaceId, deletedAt: null, date: { lt: dateOnly } },
      orderBy: { date: 'desc' },
    });

    const dailyDiff = prev
      ? totalBalance - Number(prev.totalBalance)
      : totalBalance;

    await this.prisma.dailySnapshot.upsert({
      where: { workspaceId_date: { workspaceId, date: dateOnly } },
      create: {
        id: generateId(),
        workspaceId,
        date: dateOnly,
        totalBalance,
        dailyDiff,
      },
      update: { totalBalance, dailyDiff },
    });
  }
}
