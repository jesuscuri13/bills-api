export class UpdateWorkspaceSettingsCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly weekendMultiplier?: number,
    public readonly monthlyBudgetCents?: number | null,
  ) {}
}
