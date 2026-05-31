export class GetAccountsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
