import { Injectable } from '@nestjs/common';
import type { WorkspaceInvitation as PrismaInvitation } from '@prisma/client';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import {
  WorkspaceInvitation,
  type InvitationStatus,
  type WorkspaceRole,
} from '@modules/workspace-invitations/domain';

@Injectable()
export class InvitationRepositoryImpl implements IInvitationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(invitation: WorkspaceInvitation): Promise<WorkspaceInvitation> {
    const data = {
      id: invitation.id,
      workspaceId: invitation.workspaceId,
      invitedById: invitation.invitedById,
      email: invitation.email,
      role: invitation.role,
      token: invitation.token,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
      deletedAt: invitation.deletedAt,
    };

    const raw = await this.prisma.workspaceInvitation.upsert({
      where: { id: invitation.id },
      create: data,
      update: { status: data.status, deletedAt: data.deletedAt },
    });

    return this.toDomain(raw);
  }

  async findByToken(token: string): Promise<WorkspaceInvitation | null> {
    const raw = await this.prisma.workspaceInvitation.findFirst({
      where: { token, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findById(id: string): Promise<WorkspaceInvitation | null> {
    const raw = await this.prisma.workspaceInvitation.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findPendingByWorkspace(workspaceId: string): Promise<WorkspaceInvitation[]> {
    const rows = await this.prisma.workspaceInvitation.findMany({
      where: { workspaceId, status: 'PENDING', deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findPendingByEmail(workspaceId: string, email: string): Promise<WorkspaceInvitation | null> {
    const raw = await this.prisma.workspaceInvitation.findFirst({
      where: { workspaceId, email, status: 'PENDING', deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  private toDomain(raw: PrismaInvitation): WorkspaceInvitation {
    return WorkspaceInvitation.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      invitedById: raw.invitedById,
      email: raw.email,
      role: raw.role as WorkspaceRole,
      token: raw.token,
      status: raw.status as InvitationStatus,
      expiresAt: raw.expiresAt,
      createdAt: raw.createdAt,
      deletedAt: raw.deletedAt,
    });
  }
}
