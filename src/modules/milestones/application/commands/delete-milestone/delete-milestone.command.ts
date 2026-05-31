export class DeleteMilestoneCommand {
  constructor(
    public readonly milestoneId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
