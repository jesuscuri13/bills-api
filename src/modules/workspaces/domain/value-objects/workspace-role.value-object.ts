import { InvalidWorkspaceRoleException } from '../exceptions';

export enum WorkspaceRoleEnum {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  VIEWER = 'VIEWER',
}

export class WorkspaceRole {
  constructor(private readonly value: WorkspaceRoleEnum) {}

  static create(role: string): WorkspaceRole {
    if (!Object.values(WorkspaceRoleEnum).includes(role as WorkspaceRoleEnum)) {
      throw new InvalidWorkspaceRoleException(role);
    }
    return new WorkspaceRole(role as WorkspaceRoleEnum);
  }

  getValue(): WorkspaceRoleEnum {
    return this.value;
  }

  isOwner(): boolean {
    return this.value === WorkspaceRoleEnum.OWNER;
  }

  isAdmin(): boolean {
    return this.value === WorkspaceRoleEnum.ADMIN;
  }

  canManageMembers(): boolean {
    return this.isOwner() || this.isAdmin();
  }

  canCreateContent(): boolean {
    return this.value !== WorkspaceRoleEnum.VIEWER;
  }

  canArchiveContent(): boolean {
    return this.isOwner() || this.isAdmin();
  }

  toString(): string {
    return this.value;
  }
}
