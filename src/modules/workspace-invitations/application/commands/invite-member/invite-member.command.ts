import type { WorkspaceRole } from '@modules/workspace-invitations/domain';

export class InviteMemberCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly invitedById: string,
    public readonly email: string,
    public readonly role: WorkspaceRole,
  ) {}
}
