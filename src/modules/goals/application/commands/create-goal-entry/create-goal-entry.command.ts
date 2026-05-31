export class CreateGoalEntryCommand {
  constructor(
    public readonly goalId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly amountCents: number,
    public readonly date: Date,
    public readonly options?: { note?: string; sourceAccountId?: string },
  ) {}
}
