export class CreateMilestoneCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly description: string,
    public readonly amountCents: number,
    public readonly targetDate: Date,
    public readonly options?: { accountId?: string; categoryId?: string },
  ) {}
}
