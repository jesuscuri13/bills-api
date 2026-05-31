export class GetSafeToSpendQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
