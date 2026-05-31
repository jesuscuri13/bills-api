export class CreateAccountRequestDto {
  name!: string;
  type!: string;
  currencyCode!: string;
  initialBalanceCents!: number;
  institutionId?: string;
  creditLimitCents?: number;
  accountNumber?: string;
  color?: string;
  icon?: string;
  sortOrder?: number;
}
