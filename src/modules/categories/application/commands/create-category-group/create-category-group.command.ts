export class CreateCategoryGroupCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly isIncome: boolean,
    public readonly options?: { color?: string; sortOrder?: number },
  ) {}
}
