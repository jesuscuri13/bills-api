import type { Goal } from '@modules/goals/domain';
import type { GoalEntry } from '@modules/goals/domain';
import { GoalDto } from '../dto/goal.dto';
import { GoalEntryDto } from '../dto/goal-entry.dto';

export function toGoalDto(goal: Goal, currentAmountCents: number): GoalDto {
  const dto = new GoalDto();
  dto.id = goal.id;
  dto.workspaceId = goal.workspaceId;
  dto.name = goal.name;
  dto.emoji = goal.emoji ?? null;
  dto.color = goal.color ?? null;
  dto.type = goal.type;
  dto.status = goal.status;
  dto.priority = goal.priority;
  dto.targetAmountCents = goal.targetAmountCents;
  dto.currentAmountCents = currentAmountCents;
  dto.targetDate = goal.targetDate ? goal.targetDate.toISOString().slice(0, 10) : null;
  dto.monthlyTargetCents = goal.monthlyTargetCents ?? null;
  dto.linkedAccountId = goal.linkedAccountId ?? null;
  dto.notes = goal.notes ?? null;
  dto.createdAt = goal.createdAt;
  dto.updatedAt = goal.updatedAt;
  return dto;
}

export function toGoalEntryDto(entry: GoalEntry): GoalEntryDto {
  const dto = new GoalEntryDto();
  dto.id = entry.id;
  dto.goalId = entry.goalId;
  dto.amountCents = entry.amountCents;
  dto.date = entry.date.toISOString().slice(0, 10);
  dto.note = entry.note ?? null;
  dto.sourceAccountId = entry.sourceAccountId ?? null;
  dto.createdAt = entry.createdAt;
  return dto;
}
