import type { TransactionAggregate } from '@modules/transactions/domain';
import { TransactionDto } from '../dto/transaction.dto';
import { AccountEntryDto } from '../dto/account-entry.dto';

export function toTransactionDto(aggregate: TransactionAggregate): TransactionDto {
  const { transaction, entries } = aggregate;

  const entryDtos: AccountEntryDto[] = entries.map((e) => {
    const dto = new AccountEntryDto();
    dto.id = e.id;
    dto.accountId = e.accountId;
    dto.amountCents = e.getAmountCents();
    dto.runningBalanceCents = e.runningBalanceCents;
    return dto;
  });

  const dto = new TransactionDto();
  dto.id = transaction.id;
  dto.workspaceId = transaction.workspaceId;
  dto.date = transaction.date;
  dto.description = transaction.description;
  dto.comment = transaction.comment;
  dto.type = transaction.getTypeValue();
  dto.amountCents = entryDtos[0]?.amountCents ?? 0;
  dto.categoryId = transaction.categoryId;
  dto.contactId = transaction.contactId;
  dto.createdById = transaction.createdById;
  dto.isReconciled = transaction.isReconciled;
  dto.reversalOfId = transaction.reversalOfId;
  dto.isHidden = transaction.isHidden;
  dto.entries = entryDtos;
  dto.createdAt = transaction.createdAt;
  dto.updatedAt = transaction.updatedAt;
  return dto;
}
