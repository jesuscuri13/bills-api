export class CreateTransactionRequestDto {
  date!: string; // ISO date string
  description!: string;
  type!: string;
  amountCents!: number;
  accountId!: string;
  comment?: string;
  categoryId?: string;
  contactId?: string;
  toAccountId?: string;
}
