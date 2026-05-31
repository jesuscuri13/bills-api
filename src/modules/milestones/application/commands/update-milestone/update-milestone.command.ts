export class UpdateMilestoneCommand {
  constructor(
    public readonly milestoneId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly updates: {
      description?: string;
      amountCents?: number;
      targetDate?: Date;
      accountId?: string | null;
      categoryId?: string | null;
      isPaid?: boolean;
    },
  ) {}
}
