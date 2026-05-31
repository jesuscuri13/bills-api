import { Injectable } from '@nestjs/common';
import type { RecurringTransaction as PrismaRecurring } from '@prisma/client';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import {
  RecurringTransaction,
  type RecurringFrequency,
  type TransactionType,
} from '@modules/recurring-transactions/domain';

@Injectable()
export class RecurringTransactionRepositoryImpl implements IRecurringTransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(recurring: RecurringTransaction): Promise<RecurringTransaction> {
    const data = this.toDb(recurring);
    const raw = await this.prisma.recurringTransaction.upsert({
      where: { id: recurring.id },
      create: data,
      update: data,
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<RecurringTransaction | null> {
    const raw = await this.prisma.recurringTransaction.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<RecurringTransaction[]> {
    const rows = await this.prisma.recurringTransaction.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findDue(asOf: Date): Promise<RecurringTransaction[]> {
    const rows = await this.prisma.recurringTransaction.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        nextRunAt: { lte: asOf },
      },
    });
    return rows.map((r) => this.toDomain(r));
  }

  private toDomain(raw: PrismaRecurring): RecurringTransaction {
    return RecurringTransaction.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      description: raw.description,
      type: raw.type as TransactionType,
      amountCents: Math.round(Number(raw.amount) * 100),
      accountId: raw.accountId,
      toAccountId: raw.toAccountId,
      categoryId: raw.categoryId,
      contactId: raw.contactId,
      createdById: raw.createdById,
      frequency: raw.frequency as RecurringFrequency,
      interval: raw.interval,
      startDate: raw.startDate,
      endDate: raw.endDate,
      lastRunAt: raw.lastRunAt,
      nextRunAt: raw.nextRunAt,
      isActive: raw.isActive,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }

  private toDb(r: RecurringTransaction) {
    return {
      id: r.id,
      workspaceId: r.workspaceId,
      description: r.description,
      type: r.type,
      amount: r.amountCents / 100,
      accountId: r.accountId,
      toAccountId: r.toAccountId,
      categoryId: r.categoryId,
      contactId: r.contactId,
      createdById: r.createdById,
      frequency: r.frequency,
      interval: r.interval,
      startDate: r.startDate,
      endDate: r.endDate,
      lastRunAt: r.lastRunAt,
      nextRunAt: r.nextRunAt,
      isActive: r.isActive,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      deletedAt: r.deletedAt,
    };
  }
}
