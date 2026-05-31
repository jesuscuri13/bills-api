import type { WorkspaceInvitation } from '../entities/workspace-invitation.entity';

export interface IInvitationRepository {
  save(invitation: WorkspaceInvitation): Promise<WorkspaceInvitation>;
  findByToken(token: string): Promise<WorkspaceInvitation | null>;
  findById(id: string): Promise<WorkspaceInvitation | null>;
  findPendingByWorkspace(workspaceId: string): Promise<WorkspaceInvitation[]>;
  findPendingByEmail(workspaceId: string, email: string): Promise<WorkspaceInvitation | null>;
}
