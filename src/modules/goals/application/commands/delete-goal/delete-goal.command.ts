export class DeleteGoalCommand {
  constructor(
    public readonly goalId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
