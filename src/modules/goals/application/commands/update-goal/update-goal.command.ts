import type { GoalType, GoalStatus } from '@modules/goals/domain';

export class UpdateGoalCommand {
  constructor(
    public readonly goalId: string,
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly options: {
      name?: string;
      emoji?: string | null;
      color?: string | null;
      type?: GoalType;
      status?: GoalStatus;
      priority?: number;
      targetAmountCents?: number;
      targetDate?: Date | null;
      monthlyTargetCents?: number | null;
      notes?: string | null;
    },
  ) {}
}
