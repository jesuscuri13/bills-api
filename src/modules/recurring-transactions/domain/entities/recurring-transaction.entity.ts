export type RecurringFrequency = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'YEARLY';
export type TransactionType =
  | 'EXPENSE' | 'INCOME' | 'TRANSFER'
  | 'LOAN_GIVEN' | 'LOAN_RECEIVED' | 'LOAN_REPAYMENT' | 'DEBT_REPAYMENT';

export interface RecurringTransactionPersistenceProps {
  id: string;
  workspaceId: string;
  description: string;
  type: TransactionType;
  amountCents: number;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  contactId: string | null;
  createdById: string;
  frequency: RecurringFrequency;
  interval: number;
  startDate: Date;
  endDate: Date | null;
  lastRunAt: Date | null;
  nextRunAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export class RecurringTransaction {
  id!: string;
  workspaceId!: string;
  description!: string;
  type!: TransactionType;
  amountCents!: number;
  accountId!: string;
  toAccountId!: string | null;
  categoryId!: string | null;
  contactId!: string | null;
  createdById!: string;
  frequency!: RecurringFrequency;
  interval!: number;
  startDate!: Date;
  endDate!: Date | null;
  lastRunAt!: Date | null;
  nextRunAt!: Date;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt!: Date | null;

  static create(
    id: string,
    workspaceId: string,
    userId: string,
    props: {
      description: string;
      type: TransactionType;
      amountCents: number;
      accountId: string;
      frequency: RecurringFrequency;
      interval: number;
      startDate: Date;
      toAccountId?: string;
      categoryId?: string;
      contactId?: string;
      endDate?: Date;
    },
  ): RecurringTransaction {
    const r = new RecurringTransaction();
    r.id = id;
    r.workspaceId = workspaceId;
    r.createdById = userId;
    r.description = props.description;
    r.type = props.type;
    r.amountCents = props.amountCents;
    r.accountId = props.accountId;
    r.toAccountId = props.toAccountId ?? null;
    r.categoryId = props.categoryId ?? null;
    r.contactId = props.contactId ?? null;
    r.frequency = props.frequency;
    r.interval = props.interval;
    r.startDate = props.startDate;
    r.endDate = props.endDate ?? null;
    r.lastRunAt = null;
    r.nextRunAt = props.startDate;
    r.isActive = true;
    r.createdAt = new Date();
    r.updatedAt = new Date();
    r.deletedAt = null;
    return r;
  }

  static createFromPersistence(props: RecurringTransactionPersistenceProps): RecurringTransaction {
    const r = new RecurringTransaction();
    Object.assign(r, props);
    return r;
  }

  deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  archive(): void {
    this.isActive = false;
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  markRun(runAt: Date): void {
    this.lastRunAt = runAt;
    this.nextRunAt = computeNextRunAt(runAt, this.frequency, this.interval);
    this.updatedAt = new Date();
    if (this.endDate && this.nextRunAt > this.endDate) {
      this.isActive = false;
    }
  }

  update(props: {
    description?: string;
    amountCents?: number;
    categoryId?: string | null;
    contactId?: string | null;
    endDate?: Date | null;
    isActive?: boolean;
  }): void {
    if (props.description !== undefined) this.description = props.description;
    if (props.amountCents !== undefined) this.amountCents = props.amountCents;
    if (props.categoryId !== undefined) this.categoryId = props.categoryId;
    if (props.contactId !== undefined) this.contactId = props.contactId;
    if (props.endDate !== undefined) this.endDate = props.endDate;
    if (props.isActive !== undefined) this.isActive = props.isActive;
    this.updatedAt = new Date();
  }
}

function computeNextRunAt(from: Date, frequency: RecurringFrequency, interval: number): Date {
  const d = new Date(from);
  switch (frequency) {
    case 'DAILY':    d.setDate(d.getDate() + interval); break;
    case 'WEEKLY':   d.setDate(d.getDate() + 7 * interval); break;
    case 'BIWEEKLY': d.setDate(d.getDate() + 14 * interval); break;
    case 'MONTHLY':  d.setMonth(d.getMonth() + interval); break;
    case 'YEARLY':   d.setFullYear(d.getFullYear() + interval); break;
  }
  return d;
}
