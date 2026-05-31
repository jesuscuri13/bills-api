import type { RecurringTransaction } from '../entities/recurring-transaction.entity';

export interface IRecurringTransactionRepository {
  save(recurring: RecurringTransaction): Promise<RecurringTransaction>;
  findById(id: string): Promise<RecurringTransaction | null>;
  findByWorkspaceId(workspaceId: string): Promise<RecurringTransaction[]>;
  findDue(asOf: Date): Promise<RecurringTransaction[]>;
}
