export class PaymentTransactionDto {
  id!: string;
  userId!: string;
  subscriptionId?: string;
  provider!: string;
  amountCents!: number;
  currency!: string;
  status!: string;
  providerTransactionId?: string;
  description!: string;
  failureReason?: string;
  createdAt!: Date;
  processedAt?: Date;
}
