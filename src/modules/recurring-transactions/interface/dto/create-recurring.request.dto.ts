export class CreateRecurringRequestDto {
  description!: string;
  type!: string;
  amountCents!: number;
  accountId!: string;
  frequency!: string;
  interval!: number;
  startDate!: string;
  toAccountId?: string;
  categoryId?: string;
  contactId?: string;
  endDate?: string;
}
