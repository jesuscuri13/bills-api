export class CreateAccountCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly type: string,
    public readonly currencyCode: string,
    public readonly initialBalanceCents: number,
    public readonly options?: {
      institutionId?: string;
      creditLimitCents?: number;
      accountNumber?: string;
      color?: string;
      icon?: string;
      sortOrder?: number;
    },
  ) {}
}
