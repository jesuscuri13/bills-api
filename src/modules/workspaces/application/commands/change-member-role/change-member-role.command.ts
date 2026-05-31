export class ChangeMemberRoleCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly requesterId: string,
    public readonly memberId: string,
    public readonly newRole: string,
  ) {}
}
