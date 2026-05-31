import type { Account } from '@modules/accounts/domain';
import { AccountDto } from '../dto';

export function toAccountDto(account: Account): AccountDto {
  const dto = new AccountDto();
  dto.id = account.id;
  dto.workspaceId = account.workspaceId;
  dto.name = account.name;
  dto.type = account.getTypeValue();
  dto.currencyCode = account.currencyCode;
  dto.institutionId = account.institutionId;
  dto.initialBalanceCents = account.initialBalanceCents;
  dto.currentBalanceCents = account.currentBalanceCents;
  dto.creditLimitCents = account.creditLimitCents;
  dto.availableCreditCents = account.getAvailableCreditCents();
  dto.accountNumber = account.accountNumber;
  dto.color = account.color;
  dto.icon = account.icon;
  dto.sortOrder = account.sortOrder;
  dto.isActive = account.isActive;
  dto.createdAt = account.createdAt;
  dto.updatedAt = account.updatedAt;
  return dto;
}
