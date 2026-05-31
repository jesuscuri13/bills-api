import type { Goal } from '../entities/goal.entity';
import type { GoalEntry } from '../entities/goal-entry.entity';

export interface IGoalRepository {
  save(goal: Goal): Promise<Goal>;
  update(goal: Goal): Promise<Goal>;
  findById(id: string): Promise<Goal | null>;
  findByWorkspaceId(workspaceId: string): Promise<Goal[]>;
  saveEntry(entry: GoalEntry): Promise<GoalEntry>;
  findEntryById(id: string): Promise<GoalEntry | null>;
  softDeleteEntry(entry: GoalEntry): Promise<void>;
}
