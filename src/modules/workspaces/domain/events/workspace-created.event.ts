export class WorkspaceCreatedDomainEvent {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
  ) {}
}
