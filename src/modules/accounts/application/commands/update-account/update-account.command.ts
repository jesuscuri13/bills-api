export class UpdateAccountCommand {
  constructor(
    public readonly accountId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly options?: {
      color?: string | null;
      icon?: string | null;
      accountNumber?: string | null;
    },
  ) {}
}
