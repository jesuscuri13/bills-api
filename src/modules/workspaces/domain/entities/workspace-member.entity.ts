import { WorkspaceRole, WorkspaceRoleEnum } from '../value-objects/workspace-role.value-object';

export class WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: Date;

  static create(
    id: string,
    workspaceId: string,
    userId: string,
    roleValue: WorkspaceRoleEnum = WorkspaceRoleEnum.MEMBER,
  ): WorkspaceMember {
    const member = new WorkspaceMember();
    member.id = id;
    member.workspaceId = workspaceId;
    member.userId = userId;
    member.role = new WorkspaceRole(roleValue);
    member.joinedAt = new Date();
    return member;
  }

  static createFromPersistence(props: {
    id: string;
    workspaceId: string;
    userId: string;
    role: string;
    joinedAt: Date;
  }): WorkspaceMember {
    const member = new WorkspaceMember();
    member.id = props.id;
    member.workspaceId = props.workspaceId;
    member.userId = props.userId;
    member.role = WorkspaceRole.create(props.role);
    member.joinedAt = props.joinedAt;
    return member;
  }

  updateRole(roleValue: WorkspaceRoleEnum): void {
    this.role = new WorkspaceRole(roleValue);
  }

  getRoleValue(): string {
    return this.role.getValue();
  }
}
