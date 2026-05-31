import type { Transaction } from '../entities/transaction.entity';
import type { AccountEntry } from '../entities/account-entry.entity';
import type { LoanRecord } from '../entities/loan-record.entity';

export interface TransactionAggregate {
  transaction: Transaction;
  entries: AccountEntry[];
  loanRecords: LoanRecord[];
}

export interface TransactionFilters {
  accountId?: string;
  categoryId?: string;
  contactId?: string;
  type?: string;
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
  includeHidden?: boolean;
}

export interface CreateTransactionPayload {
  transaction: Transaction;
  entries: {
    id: string;
    accountId: string;
    runningBalanceCents: number;
    expenseAmountCents?: number;
    incomeAmountCents?: number;
    transferAmountCents?: number;
    loanAmountCents?: number;
  }[];
  accountUpdates: { accountId: string; newBalanceCents: number }[];
  loanRecord?: {
    id: string;
    contactId: string;
    description: string;
    amountCents: number;
    runningBalanceCents: number;
  };
  contactUpdate?: { contactId: string; newBalanceCents: number };
}

export interface DeleteTransactionPayload {
  transactionId: string;
  entryIds: string[];
  accountUpdates: { accountId: string; newBalanceCents: number }[];
  loanRecordIds: string[];
  contactUpdate?: { contactId: string; newBalanceCents: number };
}

export interface GhostEditPayload {
  reversalTransaction: Transaction;
  reversalEntries: CreateTransactionPayload['entries'];
  reversalAccountUpdates: { accountId: string; newBalanceCents: number }[];
  reversalLoanRecord?: CreateTransactionPayload['loanRecord'];
  reversalContactUpdate?: CreateTransactionPayload['contactUpdate'];
  newTransaction: Transaction;
  newEntries: CreateTransactionPayload['entries'];
  newAccountUpdates: { accountId: string; newBalanceCents: number }[];
  newLoanRecord?: CreateTransactionPayload['loanRecord'];
  newContactUpdate?: CreateTransactionPayload['contactUpdate'];
}

export interface ITransactionRepository {
  create(payload: CreateTransactionPayload): Promise<Transaction>;
  softDelete(payload: DeleteTransactionPayload): Promise<void>;
  ghostEdit(payload: GhostEditPayload): Promise<Transaction>;
  findById(id: string): Promise<TransactionAggregate | null>;
  findByWorkspaceId(workspaceId: string, filters: TransactionFilters): Promise<TransactionAggregate[]>;
  findPrevRunningBalanceCents(accountId: string, beforeCreatedAt: Date, excludeEntryId: string): Promise<number | null>;
}
