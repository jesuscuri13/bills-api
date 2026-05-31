import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IGoalRepository } from '@modules/goals/domain';
import { Goal, GoalEntry } from '@modules/goals/domain';
import type { GoalType, GoalStatus } from '@modules/goals/domain';
import type { Goal as PrismaGoal, GoalEntry as PrismaGoalEntry } from '@prisma/client';

@Injectable()
export class GoalRepositoryImpl implements IGoalRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(goal: Goal): Promise<Goal> {
    const raw = await this.prisma.goal.create({
      data: {
        id: goal.id,
        workspaceId: goal.workspaceId,
        name: goal.name,
        emoji: goal.emoji ?? null,
        color: goal.color ?? null,
        type: goal.type,
        status: goal.status,
        priority: goal.priority,
        targetAmountCents: goal.targetAmountCents,
        targetDate: goal.targetDate ?? null,
        monthlyTargetCents: goal.monthlyTargetCents ?? null,
        linkedAccountId: goal.linkedAccountId ?? null,
        notes: goal.notes ?? null,
      },
    });
    return this.toDomain(raw);
  }

  async update(goal: Goal): Promise<Goal> {
    const raw = await this.prisma.goal.update({
      where: { id: goal.id },
      data: {
        name: goal.name,
        emoji: goal.emoji ?? null,
        color: goal.color ?? null,
        type: goal.type,
        status: goal.status,
        priority: goal.priority,
        targetAmountCents: goal.targetAmountCents,
        targetDate: goal.targetDate ?? null,
        monthlyTargetCents: goal.monthlyTargetCents ?? null,
        linkedAccountId: goal.linkedAccountId ?? null,
        notes: goal.notes ?? null,
        deletedAt: goal.deletedAt ?? null,
        updatedAt: goal.updatedAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<Goal | null> {
    const raw = await this.prisma.goal.findFirst({ where: { id, deletedAt: null } });
    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Goal[]> {
    const rows = await this.prisma.goal.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toDomain(r));
  }

  async saveEntry(entry: GoalEntry): Promise<GoalEntry> {
    const raw = await this.prisma.goalEntry.create({
      data: {
        id: entry.id,
        goalId: entry.goalId,
        amountCents: entry.amountCents,
        date: entry.date,
        note: entry.note ?? null,
        sourceAccountId: entry.sourceAccountId ?? null,
      },
    });
    return this.toDomainEntry(raw);
  }

  async findEntryById(id: string): Promise<GoalEntry | null> {
    const raw = await this.prisma.goalEntry.findFirst({ where: { id, deletedAt: null } });
    return raw ? this.toDomainEntry(raw) : null;
  }

  async softDeleteEntry(entry: GoalEntry): Promise<void> {
    await this.prisma.goalEntry.update({
      where: { id: entry.id },
      data: { deletedAt: entry.deletedAt ?? new Date() },
    });
  }

  private toDomain(raw: PrismaGoal): Goal {
    return Goal.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      name: raw.name,
      emoji: raw.emoji,
      color: raw.color,
      type: raw.type as GoalType,
      status: raw.status as GoalStatus,
      priority: raw.priority,
      targetAmountCents: raw.targetAmountCents,
      targetDate: raw.targetDate,
      monthlyTargetCents: raw.monthlyTargetCents,
      linkedAccountId: raw.linkedAccountId,
      notes: raw.notes,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }

  private toDomainEntry(raw: PrismaGoalEntry): GoalEntry {
    return GoalEntry.createFromPersistence({
      id: raw.id,
      goalId: raw.goalId,
      amountCents: raw.amountCents,
      date: raw.date,
      note: raw.note,
      sourceAccountId: raw.sourceAccountId,
      createdAt: raw.createdAt,
      deletedAt: raw.deletedAt,
    });
  }
}
