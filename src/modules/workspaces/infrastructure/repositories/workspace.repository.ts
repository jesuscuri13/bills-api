import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma/prisma.service';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Workspace, WorkspaceMember } from '@modules/workspaces/domain';
import type {
  Workspace as PrismaWorkspace,
  WorkspaceMember as PrismaWorkspaceMember,
} from '@prisma/client';

@Injectable()
export class WorkspaceRepository implements IWorkspaceRepository {
  constructor(private prisma: PrismaService) {}

  async saveWorkspace(workspace: Workspace): Promise<Workspace> {
    const saved = await this.prisma.workspace.upsert({
      where: { id: workspace.id },
      create: {
        id: workspace.id,
        name: workspace.name,
        defaultCurrency: workspace.getCurrencyCode(),
        description: workspace.description || null,
        isActive: workspace.isActive,
      },
      update: {
        name: workspace.name,
        defaultCurrency: workspace.getCurrencyCode(),
        description: workspace.description || null,
        isActive: workspace.isActive,
        weekendMultiplier: workspace.weekendMultiplier,
        monthlyBudget: workspace.monthlyBudgetCents != null ? workspace.monthlyBudgetCents / 100 : null,
        setupCompletedAt: workspace.setupCompletedAt ?? null,
        updatedAt: new Date(),
      },
    });

    return this.toDomainWorkspace(saved);
  }

  async findWorkspaceById(id: string): Promise<Workspace | null> {
    const raw = await this.prisma.workspace.findUnique({ where: { id } });
    return raw ? this.toDomainWorkspace(raw) : null;
  }

  async findWorkspacesByUserId(userId: string): Promise<Workspace[]> {
    const members = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
    });
    return members.map((m) => this.toDomainWorkspace(m.workspace));
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.workspace.count({
      where: {
        members: {
          some: {
            userId,
            workspace: { deletedAt: null },
          },
        },
      },
    });
  }

  async deleteWorkspace(id: string): Promise<void> {
    await this.prisma.workspace.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async saveMember(member: WorkspaceMember): Promise<WorkspaceMember> {
    const saved = await this.prisma.workspaceMember.upsert({
      where: { id: member.id },
      create: {
        id: member.id,
        workspaceId: member.workspaceId,
        userId: member.userId,
        role: member.getRoleValue() as PrismaWorkspaceMember['role'],
      },
      update: {
        role: member.getRoleValue() as PrismaWorkspaceMember['role'],
      },
    });
    return this.toDomainMember(saved);
  }

  async findMemberById(id: string): Promise<WorkspaceMember | null> {
    const raw = await this.prisma.workspaceMember.findUnique({ where: { id } });
    return raw ? this.toDomainMember(raw) : null;
  }

  async findMemberByWorkspaceAndUser(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMember | null> {
    const raw = await this.prisma.workspaceMember.findFirst({
      where: { workspaceId, userId, deletedAt: null },
    });
    return raw ? this.toDomainMember(raw) : null;
  }

  async findMembersByWorkspace(workspaceId: string): Promise<WorkspaceMember[]> {
    const raw = await this.prisma.workspaceMember.findMany({
      where: { workspaceId, deletedAt: null },
    });
    return raw.map((m) => this.toDomainMember(m));
  }

  async deleteMember(id: string): Promise<void> {
    await this.prisma.workspaceMember.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private toDomainWorkspace(raw: PrismaWorkspace): Workspace {
    return Workspace.createFromPersistence({
      id: raw.id,
      name: raw.name,
      currency: raw.defaultCurrency,
      description: raw.description ?? undefined,
      isActive: raw.isActive,
      weekendMultiplier: Number(raw.weekendMultiplier ?? 1.0),
      monthlyBudgetCents: raw.monthlyBudget != null ? Math.round(Number(raw.monthlyBudget) * 100) : null,
      setupCompletedAt: raw.setupCompletedAt ?? undefined,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt ?? undefined,
    });
  }

  private toDomainMember(raw: PrismaWorkspaceMember): WorkspaceMember {
    return WorkspaceMember.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      userId: raw.userId,
      role: raw.role,
      joinedAt: raw.joinedAt,
    });
  }
}
