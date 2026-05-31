export class GetRecurringQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly recurringId: string,
  ) {}
}
