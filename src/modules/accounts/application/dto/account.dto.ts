export class AccountDto {
  id!: string;
  workspaceId!: string;
  name!: string;
  type!: string;
  currencyCode!: string;
  institutionId?: string | null;
  initialBalanceCents!: number;
  currentBalanceCents!: number;
  creditLimitCents?: number | null;
  availableCreditCents?: number | null;
  accountNumber?: string | null;
  color?: string | null;
  icon?: string | null;
  sortOrder!: number;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
