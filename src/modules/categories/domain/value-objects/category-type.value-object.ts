import { InvalidArgumentException } from '@common/domain/exceptions';

const VALID_TYPES = ['EXPENSE', 'INCOME', 'TRANSFER', 'LOAN'] as const;
export type CategoryTypeValue = typeof VALID_TYPES[number];

export class CategoryType {
  private constructor(private readonly value: CategoryTypeValue) {}

  static create(value: string): CategoryType {
    if (!VALID_TYPES.includes(value as CategoryTypeValue)) {
      throw new InvalidArgumentException(`Invalid category type: ${value}`);
    }
    return new CategoryType(value as CategoryTypeValue);
  }

  getValue(): CategoryTypeValue { return this.value; }
  isExpense(): boolean { return this.value === 'EXPENSE'; }
  isIncome(): boolean { return this.value === 'INCOME'; }
  isTransfer(): boolean { return this.value === 'TRANSFER'; }
  isLoan(): boolean { return this.value === 'LOAN'; }
}
