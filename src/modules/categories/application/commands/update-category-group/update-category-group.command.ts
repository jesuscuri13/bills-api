export class UpdateCategoryGroupCommand {
  constructor(
    public readonly groupId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly options?: { color?: string | null },
  ) {}
}
