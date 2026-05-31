export class ArchiveAccountCommand {
  constructor(
    public readonly accountId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
