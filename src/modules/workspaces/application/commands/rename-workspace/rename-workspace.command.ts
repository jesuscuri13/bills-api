export class RenameWorkspaceCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly newName: string,
  ) {}
}
