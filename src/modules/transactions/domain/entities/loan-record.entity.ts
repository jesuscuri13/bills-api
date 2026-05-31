export interface LoanRecordPersistenceProps {
  id: string;
  contactId: string;
  transactionId: string;
  description: string;
  amountCents: number;
  runningBalanceCents: number;
  createdAt: Date;
  deletedAt?: Date | null;
}

export class LoanRecord {
  id!: string;
  contactId!: string;
  transactionId!: string;
  description!: string;
  amountCents!: number;
  runningBalanceCents!: number;
  createdAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static createFromPersistence(props: LoanRecordPersistenceProps): LoanRecord {
    const record = new LoanRecord();
    Object.assign(record, props);
    return record;
  }
}
