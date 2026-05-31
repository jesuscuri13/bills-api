import type { RecurringFrequency, TransactionType } from '@modules/recurring-transactions/domain';

export interface RecurringTransactionDto {
  id: string;
  workspaceId: string;
  description: string;
  type: TransactionType;
  amountCents: number;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  contactId: string | null;
  createdById: string;
  frequency: RecurringFrequency;
  interval: number;
  startDate: string; // ISO date string
  endDate: string | null;
  lastRunAt: string | null;
  nextRunAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
