export class GetTransactionsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly filters: {
      accountId?: string;
      categoryId?: string;
      contactId?: string;
      type?: string;
      dateFrom?: Date;
      dateTo?: Date;
      limit?: number;
      offset?: number;
      includeHidden?: boolean;
    } = {},
  ) {}
}
