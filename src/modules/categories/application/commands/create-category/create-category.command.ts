export class CreateCategoryCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly type: string,
    public readonly options?: {
      groupId?: string;
      icon?: string;
      color?: string;
      sortOrder?: number;
    },
  ) {}
}
