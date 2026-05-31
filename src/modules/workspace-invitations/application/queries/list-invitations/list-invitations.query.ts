export class ListInvitationsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
