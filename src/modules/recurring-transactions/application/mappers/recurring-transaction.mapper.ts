import type { RecurringTransaction } from '@modules/recurring-transactions/domain';
import type { RecurringTransactionDto } from '../dto';

export function toRecurringDto(r: RecurringTransaction): RecurringTransactionDto {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    description: r.description,
    type: r.type,
    amountCents: r.amountCents,
    accountId: r.accountId,
    toAccountId: r.toAccountId,
    categoryId: r.categoryId,
    contactId: r.contactId,
    createdById: r.createdById,
    frequency: r.frequency,
    interval: r.interval,
    startDate: r.startDate.toISOString().split('T')[0],
    endDate: r.endDate ? r.endDate.toISOString().split('T')[0] : null,
    lastRunAt: r.lastRunAt?.toISOString() ?? null,
    nextRunAt: r.nextRunAt.toISOString().split('T')[0],
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}
