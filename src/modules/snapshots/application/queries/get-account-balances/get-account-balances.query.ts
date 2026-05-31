export class GetAccountBalancesQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly accountId: string,
    public readonly from: string,
    public readonly to: string,
  ) {}
}
