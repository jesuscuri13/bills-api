import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import { Milestone } from '@modules/milestones/domain';
import type { Milestone as PrismaMilestone } from '@prisma/client';

@Injectable()
export class MilestoneRepositoryImpl implements IMilestoneRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(m: Milestone): Promise<Milestone> {
    const raw = await this.prisma.milestone.create({
      data: {
        id: m.id,
        workspaceId: m.workspaceId,
        description: m.description,
        amountCents: m.amountCents / 100,
        targetDate: m.targetDate,
        accountId: m.accountId ?? null,
        categoryId: m.categoryId ?? null,
        createdById: m.createdById,
        isPaid: m.isPaid,
        paidAt: m.paidAt ?? null,
      },
    });
    return this.toDomain(raw);
  }

  async update(m: Milestone): Promise<Milestone> {
    const raw = await this.prisma.milestone.update({
      where: { id: m.id },
      data: {
        description: m.description,
        amountCents: m.amountCents / 100,
        targetDate: m.targetDate,
        accountId: m.accountId ?? null,
        categoryId: m.categoryId ?? null,
        isPaid: m.isPaid,
        paidAt: m.paidAt ?? null,
        deletedAt: m.deletedAt ?? null,
        updatedAt: m.updatedAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<Milestone | null> {
    const raw = await this.prisma.milestone.findFirst({ where: { id, deletedAt: null } });
    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Milestone[]> {
    const rows = await this.prisma.milestone.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { targetDate: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async findPendingForMonth(workspaceId: string, year: number, month: number): Promise<Milestone[]> {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    const rows = await this.prisma.milestone.findMany({
      where: { workspaceId, deletedAt: null, isPaid: false, targetDate: { gte: start, lte: end } },
    });
    return rows.map((r) => this.toDomain(r));
  }

  private toDomain(raw: PrismaMilestone): Milestone {
    return Milestone.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      description: raw.description,
      amountCents: Math.round(Number(raw.amountCents) * 100),
      targetDate: raw.targetDate,
      accountId: raw.accountId,
      categoryId: raw.categoryId,
      createdById: raw.createdById,
      isPaid: raw.isPaid,
      paidAt: raw.paidAt,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }
}
