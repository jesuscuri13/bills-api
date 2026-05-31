import { InvalidArgumentException } from '@common/domain/exceptions';

const VALID_TYPES = ['CASH', 'BANK_CHECKING', 'BANK_SAVINGS', 'CREDIT_CARD', 'DIGITAL_WALLET', 'INVESTMENT', 'OTHER'] as const;
export type AccountTypeValue = typeof VALID_TYPES[number];

export class AccountType {
  private constructor(private readonly value: AccountTypeValue) {}

  static create(value: string): AccountType {
    if (!VALID_TYPES.includes(value as AccountTypeValue)) {
      throw new InvalidArgumentException(`Invalid account type: ${value}`);
    }
    return new AccountType(value as AccountTypeValue);
  }

  static cash(): AccountType { return new AccountType('CASH'); }
  static bankChecking(): AccountType { return new AccountType('BANK_CHECKING'); }
  static bankSavings(): AccountType { return new AccountType('BANK_SAVINGS'); }
  static creditCard(): AccountType { return new AccountType('CREDIT_CARD'); }
  static digitalWallet(): AccountType { return new AccountType('DIGITAL_WALLET'); }

  getValue(): AccountTypeValue { return this.value; }
  isCreditCard(): boolean { return this.value === 'CREDIT_CARD'; }
}
