import { Workspace } from '../entities/workspace.entity';
import { WorkspaceMember } from '../entities/workspace-member.entity';

export interface IWorkspaceRepository {
  saveWorkspace(workspace: Workspace): Promise<Workspace>;
  findWorkspaceById(id: string): Promise<Workspace | null>;
  findWorkspacesByUserId(userId: string): Promise<Workspace[]>;
  countByUserId(userId: string): Promise<number>;
  deleteWorkspace(id: string): Promise<void>;

  saveMember(member: WorkspaceMember): Promise<WorkspaceMember>;
  findMemberById(id: string): Promise<WorkspaceMember | null>;
  findMemberByWorkspaceAndUser(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMember | null>;
  findMembersByWorkspace(workspaceId: string): Promise<WorkspaceMember[]>;
  deleteMember(id: string): Promise<void>;
}
