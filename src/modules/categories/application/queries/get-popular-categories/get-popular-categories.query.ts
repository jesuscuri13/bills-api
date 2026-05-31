export class GetPopularCategoriesQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly type: string,
    public readonly limit: number = 6,
  ) {}
}
