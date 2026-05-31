export class GetCategoryGroupsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
