export class ArchiveCategoryCommand {
  constructor(
    public readonly categoryId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
