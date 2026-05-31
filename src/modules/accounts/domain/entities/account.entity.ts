import { AccountType } from '../value-objects';

export interface AccountPersistenceProps {
  id: string;
  workspaceId: string;
  name: string;
  type: string;
  currencyCode: string;
  institutionId?: string | null;
  // All balances stored as integer cents in the domain layer.
  // Repository converts: DB Decimal(15,2) × 100 → cents on read, ÷ 100 on write.
  initialBalanceCents: number;
  currentBalanceCents: number;
  creditLimitCents?: number | null;
  accountNumber?: string | null;
  color?: string | null;
  icon?: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class Account {
  id!: string;
  workspaceId!: string;
  name!: string;
  type!: AccountType;
  currencyCode!: string;
  institutionId?: string | null;
  initialBalanceCents!: number;
  currentBalanceCents!: number;
  creditLimitCents?: number | null;
  accountNumber?: string | null;
  color?: string | null;
  icon?: string | null;
  sortOrder!: number;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    name: string,
    type: string,
    currencyCode: string,
    initialBalanceCents: number,
    options?: {
      institutionId?: string;
      creditLimitCents?: number;
      accountNumber?: string;
      color?: string;
      icon?: string;
      sortOrder?: number;
    },
  ): Account {
    const account = new Account();
    account.id = id;
    account.workspaceId = workspaceId;
    account.name = name;
    account.type = AccountType.create(type);
    account.currencyCode = currencyCode;
    account.initialBalanceCents = initialBalanceCents;
    account.currentBalanceCents = initialBalanceCents;
    account.institutionId = options?.institutionId ?? null;
    account.creditLimitCents = options?.creditLimitCents ?? null;
    account.accountNumber = options?.accountNumber ?? null;
    account.color = options?.color ?? null;
    account.icon = options?.icon ?? null;
    account.sortOrder = options?.sortOrder ?? 0;
    account.isActive = true;
    account.createdAt = new Date();
    account.updatedAt = new Date();
    return account;
  }

  static createFromPersistence(props: AccountPersistenceProps): Account {
    const account = new Account();
    account.id = props.id;
    account.workspaceId = props.workspaceId;
    account.name = props.name;
    account.type = AccountType.create(props.type);
    account.currencyCode = props.currencyCode;
    account.institutionId = props.institutionId;
    account.initialBalanceCents = props.initialBalanceCents;
    account.currentBalanceCents = props.currentBalanceCents;
    account.creditLimitCents = props.creditLimitCents;
    account.accountNumber = props.accountNumber;
    account.color = props.color;
    account.icon = props.icon;
    account.sortOrder = props.sortOrder;
    account.isActive = props.isActive;
    account.createdAt = props.createdAt;
    account.updatedAt = props.updatedAt;
    account.deletedAt = props.deletedAt;
    return account;
  }

  updateDetails(name: string, options?: { color?: string | null; icon?: string | null; accountNumber?: string | null }): void {
    this.name = name;
    if (options?.color !== undefined) this.color = options.color;
    if (options?.icon !== undefined) this.icon = options.icon;
    if (options?.accountNumber !== undefined) this.accountNumber = options.accountNumber;
    this.updatedAt = new Date();
  }

  updateBalance(newBalanceCents: number): void {
    this.currentBalanceCents = newBalanceCents;
    this.updatedAt = new Date();
  }

  archive(): void {
    this.isActive = false;
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  restore(): void {
    this.isActive = true;
    this.updatedAt = new Date();
  }

  // For CREDIT_CARD: available = limit + currentBalance (currentBalance is negative when in debt)
  getAvailableCreditCents(): number | null {
    if (!this.type.isCreditCard() || this.creditLimitCents == null) return null;
    return this.creditLimitCents + this.currentBalanceCents;
  }

  getTypeValue(): string {
    return this.type.getValue();
  }

  isCreditCard(): boolean {
    return this.type.isCreditCard();
  }
}
