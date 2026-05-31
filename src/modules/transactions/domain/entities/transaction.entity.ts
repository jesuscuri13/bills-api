import { TransactionType } from '../value-objects';

export interface TransactionPersistenceProps {
  id: string;
  workspaceId: string;
  date: Date;
  description: string;
  comment?: string | null;
  type: string;
  categoryId?: string | null;
  contactId?: string | null;
  createdById: string;
  isReconciled: boolean;
  recurringId?: string | null;
  reversalOfId?: string | null;
  isHidden?: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class Transaction {
  id!: string;
  workspaceId!: string;
  date!: Date;
  description!: string;
  comment?: string | null;
  type!: TransactionType;
  categoryId?: string | null;
  contactId?: string | null;
  createdById!: string;
  isReconciled!: boolean;
  recurringId?: string | null;
  reversalOfId?: string | null;
  isHidden!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    date: Date,
    description: string,
    type: string,
    createdById: string,
    options?: {
      comment?: string;
      categoryId?: string;
      contactId?: string;
      recurringId?: string;
      reversalOfId?: string;
      isHidden?: boolean;
    },
  ): Transaction {
    const tx = new Transaction();
    tx.id = id;
    tx.workspaceId = workspaceId;
    tx.date = date;
    tx.description = description;
    tx.type = TransactionType.create(type);
    tx.createdById = createdById;
    tx.comment = options?.comment ?? null;
    tx.categoryId = options?.categoryId ?? null;
    tx.contactId = options?.contactId ?? null;
    tx.recurringId = options?.recurringId ?? null;
    tx.reversalOfId = options?.reversalOfId ?? null;
    tx.isHidden = options?.isHidden ?? false;
    tx.isReconciled = false;
    tx.createdAt = new Date();
    tx.updatedAt = new Date();
    return tx;
  }

  static createFromPersistence(props: TransactionPersistenceProps): Transaction {
    const tx = new Transaction();
    tx.id = props.id;
    tx.workspaceId = props.workspaceId;
    tx.date = props.date;
    tx.description = props.description;
    tx.comment = props.comment;
    tx.type = TransactionType.create(props.type);
    tx.categoryId = props.categoryId;
    tx.contactId = props.contactId;
    tx.createdById = props.createdById;
    tx.isReconciled = props.isReconciled;
    tx.recurringId = props.recurringId;
    tx.reversalOfId = props.reversalOfId ?? null;
    tx.isHidden = props.isHidden ?? false;
    tx.createdAt = props.createdAt;
    tx.updatedAt = props.updatedAt;
    tx.deletedAt = props.deletedAt;
    return tx;
  }

  softDelete(): void {
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  getTypeValue(): string { return this.type.getValue(); }
  isTransfer(): boolean { return this.type.isTransfer(); }
  isLoan(): boolean { return this.type.isLoan(); }
}
