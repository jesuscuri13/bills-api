export class PaymentFailedEvent {
  constructor(
    readonly transactionId: string,
    readonly userId: string,
    readonly reason: string,
    readonly timestamp: Date = new Date(),
  ) {}
}
