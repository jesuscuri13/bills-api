export class UpdateContactCommand {
  constructor(
    public readonly contactId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly options?: { notes?: string | null; openingDebtCents?: number | null },
  ) {}
}
