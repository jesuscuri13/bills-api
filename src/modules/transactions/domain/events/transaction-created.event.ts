export class TransactionCreatedEvent {
  constructor(
    public readonly transactionId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly type: string,
    public readonly amountCents: number,
  ) {}
}
