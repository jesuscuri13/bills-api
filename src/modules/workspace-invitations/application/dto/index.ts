import type { InvitationStatus, WorkspaceRole } from '../../../workspace-invitations/domain';

export interface InvitationDto {
  id: string;
  workspaceId: string;
  invitedById: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
}
