export class CreateTransactionCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly date: Date,
    public readonly description: string,
    public readonly type: string,
    public readonly amountCents: number,
    public readonly accountId: string,
    public readonly options?: {
      comment?: string;
      categoryId?: string;
      contactId?: string;
      toAccountId?: string; // required for TRANSFER
      recurringId?: string;
    },
  ) {}
}
