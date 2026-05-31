export class GetNetWorthQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly baseCurrency: string,
  ) {}
}
