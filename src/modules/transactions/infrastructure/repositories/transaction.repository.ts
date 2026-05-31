import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type {
  ITransactionRepository,
  TransactionAggregate,
  TransactionFilters,
  CreateTransactionPayload,
  DeleteTransactionPayload,
  GhostEditPayload,
} from '@modules/transactions/domain';
import { Transaction, AccountEntry, LoanRecord } from '@modules/transactions/domain';
import type {
  Transaction as PrismaTransaction,
  AccountEntry as PrismaAccountEntry,
  LoanRecord as PrismaLoanRecord,
} from '@prisma/client';

@Injectable()
export class TransactionRepositoryImpl implements ITransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(payload: CreateTransactionPayload): Promise<Transaction> {
    const { transaction, entries, accountUpdates, loanRecord, contactUpdate } = payload;

    await this.prisma.$transaction(async (tx) => {
      // 1. Create transaction
      await tx.transaction.create({
        data: {
          id: transaction.id,
          workspaceId: transaction.workspaceId,
          date: transaction.date,
          description: transaction.description,
          comment: transaction.comment ?? null,
          type: transaction.getTypeValue() as PrismaTransaction['type'],
          categoryId: transaction.categoryId ?? null,
          contactId: transaction.contactId ?? null,
          createdById: transaction.createdById,
          isReconciled: transaction.isReconciled,
          recurringId: transaction.recurringId ?? null,
          reversalOfId: transaction.reversalOfId ?? null,
          isHidden: transaction.isHidden,
        },
      });

      // 2. Create account entries
      for (const entry of entries) {
        await tx.accountEntry.create({
          data: {
            id: entry.id,
            transactionId: transaction.id,
            accountId: entry.accountId,
            expenseAmount: entry.expenseAmountCents != null ? entry.expenseAmountCents / 100 : null,
            incomeAmount: entry.incomeAmountCents != null ? entry.incomeAmountCents / 100 : null,
            transferAmount: entry.transferAmountCents != null ? entry.transferAmountCents / 100 : null,
            loanAmount: entry.loanAmountCents != null ? entry.loanAmountCents / 100 : null,
            runningBalance: entry.runningBalanceCents / 100,
          },
        });
      }

      // 3. Update account balances
      for (const update of accountUpdates) {
        await tx.account.update({
          where: { id: update.accountId },
          data: { currentBalance: update.newBalanceCents / 100, updatedAt: new Date() },
        });
      }

      // 4. Create loan record and update contact balance
      if (loanRecord) {
        await tx.loanRecord.create({
          data: {
            id: loanRecord.id,
            contactId: loanRecord.contactId,
            transactionId: transaction.id,
            description: loanRecord.description,
            amount: loanRecord.amountCents / 100,
            runningBalance: loanRecord.runningBalanceCents / 100,
          },
        });
      }
      if (contactUpdate) {
        await tx.contact.update({
          where: { id: contactUpdate.contactId },
          data: { currentBalance: contactUpdate.newBalanceCents / 100, updatedAt: new Date() },
        });
      }
    });

    return transaction;
  }

  async softDelete(payload: DeleteTransactionPayload): Promise<void> {
    const { transactionId, entryIds, accountUpdates, loanRecordIds, contactUpdate } = payload;
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id: transactionId },
        data: { deletedAt: now, updatedAt: now },
      });

      if (entryIds.length > 0) {
        await tx.accountEntry.updateMany({
          where: { id: { in: entryIds } },
          data: { deletedAt: now },
        });
      }

      for (const update of accountUpdates) {
        await tx.account.update({
          where: { id: update.accountId },
          data: { currentBalance: update.newBalanceCents / 100, updatedAt: now },
        });
      }

      if (loanRecordIds.length > 0) {
        await tx.loanRecord.updateMany({
          where: { id: { in: loanRecordIds } },
          data: { deletedAt: now },
        });
      }

      if (contactUpdate) {
        await tx.contact.update({
          where: { id: contactUpdate.contactId },
          data: { currentBalance: contactUpdate.newBalanceCents / 100, updatedAt: now },
        });
      }
    });
  }

  async findById(id: string): Promise<TransactionAggregate | null> {
    const raw = await this.prisma.transaction.findFirst({
      where: { id, deletedAt: null }, // findById includes hidden (used internally + admin)
      include: {
        accountEntries: { where: { deletedAt: null } },
        loanRecords: { where: { deletedAt: null } },
      },
    });
    if (!raw) return null;
    return this.toAggregate(raw);
  }

  async ghostEdit(payload: GhostEditPayload): Promise<Transaction> {
    await this.prisma.$transaction(async (tx) => {
      // Hide the original so it no longer appears in reports or UI
      if (payload.reversalTransaction.reversalOfId) {
        await tx.transaction.update({
          where: { id: payload.reversalTransaction.reversalOfId },
          data: { isHidden: true },
        });
      }

      // Create the hidden reversal transaction + entries + account/contact updates
      await tx.transaction.create({
        data: {
          id: payload.reversalTransaction.id,
          workspaceId: payload.reversalTransaction.workspaceId,
          date: payload.reversalTransaction.date,
          description: payload.reversalTransaction.description,
          comment: payload.reversalTransaction.comment ?? null,
          type: payload.reversalTransaction.getTypeValue() as PrismaTransaction['type'],
          categoryId: payload.reversalTransaction.categoryId ?? null,
          contactId: payload.reversalTransaction.contactId ?? null,
          createdById: payload.reversalTransaction.createdById,
          isReconciled: payload.reversalTransaction.isReconciled,
          reversalOfId: payload.reversalTransaction.reversalOfId ?? null,
          isHidden: payload.reversalTransaction.isHidden,
        },
      });
      for (const entry of payload.reversalEntries) {
        await tx.accountEntry.create({
          data: {
            id: entry.id,
            transactionId: payload.reversalTransaction.id,
            accountId: entry.accountId,
            expenseAmount: entry.expenseAmountCents != null ? entry.expenseAmountCents / 100 : null,
            incomeAmount: entry.incomeAmountCents != null ? entry.incomeAmountCents / 100 : null,
            transferAmount: entry.transferAmountCents != null ? entry.transferAmountCents / 100 : null,
            loanAmount: entry.loanAmountCents != null ? entry.loanAmountCents / 100 : null,
            runningBalance: entry.runningBalanceCents / 100,
          },
        });
      }
      for (const update of payload.reversalAccountUpdates) {
        await tx.account.update({
          where: { id: update.accountId },
          data: { currentBalance: update.newBalanceCents / 100, updatedAt: new Date() },
        });
      }
      if (payload.reversalLoanRecord) {
        await tx.loanRecord.create({
          data: {
            id: payload.reversalLoanRecord.id,
            contactId: payload.reversalLoanRecord.contactId,
            transactionId: payload.reversalTransaction.id,
            description: payload.reversalLoanRecord.description,
            amount: payload.reversalLoanRecord.amountCents / 100,
            runningBalance: payload.reversalLoanRecord.runningBalanceCents / 100,
          },
        });
      }
      if (payload.reversalContactUpdate) {
        await tx.contact.update({
          where: { id: payload.reversalContactUpdate.contactId },
          data: { currentBalance: payload.reversalContactUpdate.newBalanceCents / 100, updatedAt: new Date() },
        });
      }

      // Create the new corrected transaction + entries + account/contact updates
      await tx.transaction.create({
        data: {
          id: payload.newTransaction.id,
          workspaceId: payload.newTransaction.workspaceId,
          date: payload.newTransaction.date,
          description: payload.newTransaction.description,
          comment: payload.newTransaction.comment ?? null,
          type: payload.newTransaction.getTypeValue() as PrismaTransaction['type'],
          categoryId: payload.newTransaction.categoryId ?? null,
          contactId: payload.newTransaction.contactId ?? null,
          createdById: payload.newTransaction.createdById,
          isReconciled: payload.newTransaction.isReconciled,
          reversalOfId: payload.newTransaction.reversalOfId ?? null,
          isHidden: payload.newTransaction.isHidden,
        },
      });
      for (const entry of payload.newEntries) {
        await tx.accountEntry.create({
          data: {
            id: entry.id,
            transactionId: payload.newTransaction.id,
            accountId: entry.accountId,
            expenseAmount: entry.expenseAmountCents != null ? entry.expenseAmountCents / 100 : null,
            incomeAmount: entry.incomeAmountCents != null ? entry.incomeAmountCents / 100 : null,
            transferAmount: entry.transferAmountCents != null ? entry.transferAmountCents / 100 : null,
            loanAmount: entry.loanAmountCents != null ? entry.loanAmountCents / 100 : null,
            runningBalance: entry.runningBalanceCents / 100,
          },
        });
      }
      for (const update of payload.newAccountUpdates) {
        await tx.account.update({
          where: { id: update.accountId },
          data: { currentBalance: update.newBalanceCents / 100, updatedAt: new Date() },
        });
      }
      if (payload.newLoanRecord) {
        await tx.loanRecord.create({
          data: {
            id: payload.newLoanRecord.id,
            contactId: payload.newLoanRecord.contactId,
            transactionId: payload.newTransaction.id,
            description: payload.newLoanRecord.description,
            amount: payload.newLoanRecord.amountCents / 100,
            runningBalance: payload.newLoanRecord.runningBalanceCents / 100,
          },
        });
      }
      if (payload.newContactUpdate) {
        await tx.contact.update({
          where: { id: payload.newContactUpdate.contactId },
          data: { currentBalance: payload.newContactUpdate.newBalanceCents / 100, updatedAt: new Date() },
        });
      }
    });
    return payload.newTransaction;
  }

  async findByWorkspaceId(workspaceId: string, filters: TransactionFilters): Promise<TransactionAggregate[]> {
    const rows = await this.prisma.transaction.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        isHidden: filters.includeHidden ? undefined : false,
        ...(filters.accountId && {
          accountEntries: { some: { accountId: filters.accountId, deletedAt: null } },
        }),
        ...(filters.categoryId && { categoryId: filters.categoryId }),
        ...(filters.contactId && { contactId: filters.contactId }),
        ...(filters.type && { type: filters.type as PrismaTransaction['type'] }),
        ...(filters.dateFrom || filters.dateTo
          ? {
              date: {
                ...(filters.dateFrom && { gte: filters.dateFrom }),
                ...(filters.dateTo && { lte: filters.dateTo }),
              },
            }
          : {}),
      },
      include: {
        accountEntries: { where: { deletedAt: null } },
        loanRecords: { where: { deletedAt: null } },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: filters.limit ?? 50,
      skip: filters.offset ?? 0,
    });

    return rows.map((r) => this.toAggregate(r));
  }

  async findPrevRunningBalanceCents(
    accountId: string,
    beforeCreatedAt: Date,
    excludeEntryId: string,
  ): Promise<number | null> {
    const raw = await this.prisma.accountEntry.findFirst({
      where: {
        accountId,
        deletedAt: null,
        id: { not: excludeEntryId },
        createdAt: { lt: beforeCreatedAt },
      },
      orderBy: { createdAt: 'desc' },
    });
    return raw ? Math.round(Number(raw.runningBalance) * 100) : null;
  }

  private toAggregate(raw: PrismaTransaction & {
    accountEntries: PrismaAccountEntry[];
    loanRecords: PrismaLoanRecord[];
  }): TransactionAggregate {
    const transaction = Transaction.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      date: raw.date,
      description: raw.description,
      comment: raw.comment,
      type: raw.type,
      categoryId: raw.categoryId,
      contactId: raw.contactId,
      createdById: raw.createdById,
      isReconciled: raw.isReconciled,
      recurringId: raw.recurringId,
      reversalOfId: raw.reversalOfId,
      isHidden: raw.isHidden,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });

    const entries = raw.accountEntries.map((e) =>
      AccountEntry.createFromPersistence({
        id: e.id,
        transactionId: e.transactionId,
        accountId: e.accountId,
        transferAmountCents: e.transferAmount != null ? Math.round(Number(e.transferAmount) * 100) : null,
        loanAmountCents: e.loanAmount != null ? Math.round(Number(e.loanAmount) * 100) : null,
        incomeAmountCents: e.incomeAmount != null ? Math.round(Number(e.incomeAmount) * 100) : null,
        expenseAmountCents: e.expenseAmount != null ? Math.round(Number(e.expenseAmount) * 100) : null,
        runningBalanceCents: Math.round(Number(e.runningBalance) * 100),
        createdAt: e.createdAt,
        deletedAt: e.deletedAt,
      }),
    );

    const loanRecords = raw.loanRecords.map((r) =>
      LoanRecord.createFromPersistence({
        id: r.id,
        contactId: r.contactId,
        transactionId: r.transactionId,
        description: r.description,
        amountCents: Math.round(Number(r.amount) * 100),
        runningBalanceCents: Math.round(Number(r.runningBalance) * 100),
        createdAt: r.createdAt,
        deletedAt: r.deletedAt,
      }),
    );

    return { transaction, entries, loanRecords };
  }
}
