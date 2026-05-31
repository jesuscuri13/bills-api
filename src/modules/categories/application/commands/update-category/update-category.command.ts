export class UpdateCategoryCommand {
  constructor(
    public readonly categoryId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly options?: {
      groupId?: string | null;
      icon?: string | null;
      color?: string | null;
    },
  ) {}
}
