export class CompleteWorkspaceSetupCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
