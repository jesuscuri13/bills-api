export class CreateWorkspaceCommand {
  constructor(
    public readonly userId: string,
    public readonly name: string,
    public readonly currency: string = 'USD',
    public readonly description?: string,
  ) {}
}
