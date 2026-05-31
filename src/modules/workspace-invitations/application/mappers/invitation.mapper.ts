import type { WorkspaceInvitation } from '@modules/workspace-invitations/domain';
import type { InvitationDto } from '../dto';

export function toInvitationDto(inv: WorkspaceInvitation): InvitationDto {
  return {
    id: inv.id,
    workspaceId: inv.workspaceId,
    invitedById: inv.invitedById,
    email: inv.email,
    role: inv.role,
    status: inv.status,
    expiresAt: inv.expiresAt.toISOString(),
    createdAt: inv.createdAt.toISOString(),
  };
}
