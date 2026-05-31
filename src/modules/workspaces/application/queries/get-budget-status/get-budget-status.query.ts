export class GetBudgetStatusQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly date?: string, // YYYY-MM-DD from frontend (user's local date)
  ) {}
}
