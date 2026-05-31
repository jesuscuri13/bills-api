export class CancelInvitationCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly invitationId: string,
  ) {}
}
