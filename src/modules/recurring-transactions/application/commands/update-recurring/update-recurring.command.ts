export class UpdateRecurringCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly recurringId: string,
    public readonly updates: {
      description?: string;
      amountCents?: number;
      categoryId?: string | null;
      contactId?: string | null;
      endDate?: string | null;
      isActive?: boolean;
    },
  ) {}
}
