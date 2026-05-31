export interface AccountEntryPersistenceProps {
  id: string;
  transactionId: string;
  accountId: string;
  transferAmountCents?: number | null;
  loanAmountCents?: number | null;
  incomeAmountCents?: number | null;
  expenseAmountCents?: number | null;
  runningBalanceCents: number;
  createdAt: Date;
  deletedAt?: Date | null;
}

export class AccountEntry {
  id!: string;
  transactionId!: string;
  accountId!: string;
  transferAmountCents?: number | null;
  loanAmountCents?: number | null;
  incomeAmountCents?: number | null;
  expenseAmountCents?: number | null;
  runningBalanceCents!: number;
  createdAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static createFromPersistence(props: AccountEntryPersistenceProps): AccountEntry {
    const entry = new AccountEntry();
    Object.assign(entry, props);
    return entry;
  }

  // Returns the first non-null amount, regardless of type
  getAmountCents(): number {
    return (
      this.expenseAmountCents ??
      this.incomeAmountCents ??
      this.transferAmountCents ??
      this.loanAmountCents ??
      0
    );
  }
}
