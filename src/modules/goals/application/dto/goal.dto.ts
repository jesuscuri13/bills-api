import type { GoalType, GoalStatus } from '@modules/goals/domain';

export class GoalDto {
  id!: string;
  workspaceId!: string;
  name!: string;
  emoji!: string | null;
  color!: string | null;
  type!: GoalType;
  status!: GoalStatus;
  priority!: number;
  targetAmountCents!: number;
  currentAmountCents!: number;
  targetDate!: string | null;
  monthlyTargetCents!: number | null;
  linkedAccountId!: string | null;
  notes!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
}
