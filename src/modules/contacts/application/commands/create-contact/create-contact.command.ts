export class CreateContactCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly options?: { notes?: string },
  ) {}
}
