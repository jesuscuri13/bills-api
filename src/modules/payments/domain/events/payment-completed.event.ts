export class PaymentCompletedEvent {
  constructor(
    readonly transactionId: string,
    readonly userId: string,
    readonly subscriptionId: string | null,
    readonly amountCents: number,
    readonly targetPlan?: string,
    readonly timestamp: Date = new Date(),
  ) {}
}
