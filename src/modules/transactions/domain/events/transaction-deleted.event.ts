export class TransactionDeletedEvent {
  constructor(
    public readonly transactionId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
