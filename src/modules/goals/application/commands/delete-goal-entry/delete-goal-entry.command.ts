export class DeleteGoalEntryCommand {
  constructor(
    public readonly entryId: string,
    public readonly goalId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
