import { PaymentProvider } from '../value-objects';
import { PaymentStatusEnum } from '../value-objects/payment-status.value-object';

export interface PaymentTransactionPersistenceProps {
  id: string;
  userId: string;
  subscriptionId?: string | null;
  paymentMethodId?: string | null;
  provider: string;
  amountCents: number;
  currency: string;
  status: string;
  description: string;
  providerTransactionId?: string | null;
  metadata?: Record<string, unknown> | null;
  webhookData?: Record<string, unknown> | null;
  failureReason?: string | null;
  processedAt?: Date | null;
  createdAt: Date;
}

export class PaymentTransaction {
  id!: string;
  userId!: string;
  subscriptionId?: string | null;
  paymentMethodId?: string | null;
  provider!: PaymentProvider;
  amountCents!: number;
  currency!: string;
  status!: PaymentStatusEnum;
  description!: string;
  providerTransactionId?: string | null;
  metadata?: Record<string, unknown> | null;
  webhookData?: Record<string, unknown> | null;
  failureReason?: string | null;
  processedAt?: Date | null;
  createdAt!: Date;

  private constructor() { }

  static create(
    id: string,
    userId: string,
    provider: PaymentProvider,
    amountCents: number,
    currency: string = 'PEN',
    description: string = '',
  ): PaymentTransaction {
    const transaction = new PaymentTransaction();
    transaction.id = id;
    transaction.userId = userId;
    transaction.provider = provider;
    transaction.amountCents = amountCents;
    transaction.currency = currency;
    transaction.status = PaymentStatusEnum.PENDING;
    transaction.description = description;
    transaction.createdAt = new Date();
    return transaction;
  }

  static createFromPersistence(props: PaymentTransactionPersistenceProps): PaymentTransaction {
    const transaction = new PaymentTransaction();
    transaction.id = props.id;
    transaction.userId = props.userId;
    transaction.subscriptionId = props.subscriptionId;
    transaction.paymentMethodId = props.paymentMethodId;
    transaction.provider = PaymentProvider.create(props.provider);
    transaction.amountCents = props.amountCents;
    transaction.currency = props.currency;
    transaction.status = props.status as PaymentStatusEnum;
    transaction.description = props.description;
    transaction.providerTransactionId = props.providerTransactionId;
    transaction.metadata = props.metadata;
    transaction.webhookData = props.webhookData;
    transaction.failureReason = props.failureReason;
    transaction.processedAt = props.processedAt;
    transaction.createdAt = props.createdAt;
    return transaction;
  }

  complete(providerTransactionId: string): void {
    this.status = PaymentStatusEnum.COMPLETED;
    this.providerTransactionId = providerTransactionId;
    this.processedAt = new Date();
  }

  fail(reason: string): void {
    this.status = PaymentStatusEnum.FAILED;
    this.failureReason = reason;
    this.processedAt = new Date();
  }

  isManual(): boolean {
    return this.provider.getValue() === 'MANUAL';
  }

  isPending(): boolean {
    return this.status === PaymentStatusEnum.PENDING;
  }

  isCompleted(): boolean {
    return this.status === PaymentStatusEnum.COMPLETED;
  }

  isFailed(): boolean {
    return this.status === PaymentStatusEnum.FAILED;
  }

  getTargetPlan(): string | undefined {
    return (this.metadata as Record<string, unknown>)?.targetPlan as string | undefined;
  }

  getProviderValue(): string {
    return this.provider.getValue();
  }
}
