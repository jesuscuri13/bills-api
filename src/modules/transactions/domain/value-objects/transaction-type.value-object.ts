import { InvalidArgumentException } from '@common/domain/exceptions';

const VALID_TYPES = [
  'EXPENSE', 'INCOME', 'TRANSFER',
  'LOAN_GIVEN', 'LOAN_RECEIVED', 'LOAN_REPAYMENT', 'DEBT_REPAYMENT',
] as const;
export type TransactionTypeValue = typeof VALID_TYPES[number];

export class TransactionType {
  private constructor(private readonly value: TransactionTypeValue) {}

  static create(value: string): TransactionType {
    if (!VALID_TYPES.includes(value as TransactionTypeValue)) {
      throw new InvalidArgumentException(`Invalid transaction type: ${value}`);
    }
    return new TransactionType(value as TransactionTypeValue);
  }

  getValue(): TransactionTypeValue { return this.value; }
  isExpense(): boolean { return this.value === 'EXPENSE'; }
  isIncome(): boolean { return this.value === 'INCOME'; }
  isTransfer(): boolean { return this.value === 'TRANSFER'; }
  isLoan(): boolean { return ['LOAN_GIVEN', 'LOAN_RECEIVED', 'LOAN_REPAYMENT', 'DEBT_REPAYMENT'].includes(this.value); }
  requiresContact(): boolean { return this.isLoan(); }
  requiresToAccount(): boolean { return this.isTransfer(); }

  // Returns the signed multiplier for the primary account balance change
  primaryAccountDeltaSign(): 1 | -1 {
    if (this.value === 'INCOME' || this.value === 'LOAN_RECEIVED' || this.value === 'LOAN_REPAYMENT') return 1;
    return -1; // EXPENSE, TRANSFER (source), LOAN_GIVEN, DEBT_REPAYMENT
  }

  // Returns the signed multiplier for the contact balance change
  contactDeltaSign(): 1 | -1 {
    // positive = they owe us more; negative = we owe them more
    if (this.value === 'LOAN_GIVEN' || this.value === 'DEBT_REPAYMENT') return 1;
    return -1; // LOAN_RECEIVED, LOAN_REPAYMENT
  }
}
