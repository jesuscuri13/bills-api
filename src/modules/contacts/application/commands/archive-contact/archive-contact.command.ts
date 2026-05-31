export class ArchiveContactCommand {
  constructor(
    public readonly contactId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
