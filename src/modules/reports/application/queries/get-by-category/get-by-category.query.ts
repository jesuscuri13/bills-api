export class GetByCategoryQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly from: string,
    public readonly to: string,
    public readonly type: 'INCOME' | 'EXPENSE',
  ) {}
}
