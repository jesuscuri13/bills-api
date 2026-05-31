import type { RecurringFrequency, TransactionType } from '@modules/recurring-transactions/domain';

export class CreateRecurringCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly description: string,
    public readonly type: TransactionType,
    public readonly amountCents: number,
    public readonly accountId: string,
    public readonly frequency: RecurringFrequency,
    public readonly interval: number,
    public readonly startDate: string,
    public readonly options?: {
      toAccountId?: string;
      categoryId?: string;
      contactId?: string;
      endDate?: string;
    },
  ) {}
}
