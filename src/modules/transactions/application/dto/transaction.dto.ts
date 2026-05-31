import type { AccountEntryDto } from './account-entry.dto';

export class TransactionDto {
  id!: string;
  workspaceId!: string;
  date!: Date;
  description!: string;
  comment?: string | null;
  type!: string;
  amountCents!: number;
  categoryId?: string | null;
  contactId?: string | null;
  createdById!: string;
  isReconciled!: boolean;
  reversalOfId?: string | null;
  isHidden!: boolean;
  entries!: AccountEntryDto[];
  createdAt!: Date;
  updatedAt!: Date;
}
