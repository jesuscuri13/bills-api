export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';

export interface InvitationPersistenceProps {
  id: string;
  workspaceId: string;
  invitedById: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  status: InvitationStatus;
  expiresAt: Date;
  createdAt: Date;
  deletedAt: Date | null;
}

export class WorkspaceInvitation {
  id!: string;
  workspaceId!: string;
  invitedById!: string;
  email!: string;
  role!: WorkspaceRole;
  token!: string;
  status!: InvitationStatus;
  expiresAt!: Date;
  createdAt!: Date;
  deletedAt!: Date | null;

  static create(
    id: string,
    workspaceId: string,
    invitedById: string,
    email: string,
    token: string,
    role: WorkspaceRole = 'MEMBER',
    ttlDays = 7,
  ): WorkspaceInvitation {
    const inv = new WorkspaceInvitation();
    inv.id = id;
    inv.workspaceId = workspaceId;
    inv.invitedById = invitedById;
    inv.email = email.toLowerCase().trim();
    inv.role = role;
    inv.token = token;
    inv.status = 'PENDING';
    inv.expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
    inv.createdAt = new Date();
    inv.deletedAt = null;
    return inv;
  }

  static createFromPersistence(props: InvitationPersistenceProps): WorkspaceInvitation {
    const inv = new WorkspaceInvitation();
    Object.assign(inv, props);
    return inv;
  }

  accept(): void {
    this.status = 'ACCEPTED';
  }

  decline(): void {
    this.status = 'DECLINED';
  }

  cancel(): void {
    this.status = 'DECLINED';
    this.deletedAt = new Date();
  }

  isExpired(): boolean {
    return this.expiresAt < new Date();
  }

  isPending(): boolean {
    return this.status === 'PENDING';
  }
}
