export class MemberAddedDomainEvent {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly role: string,
  ) {}
}
