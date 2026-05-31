import type { GoalType, GoalStatus } from '@modules/goals/domain';

export class CreateGoalCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly targetAmountCents: number,
    public readonly options?: {
      emoji?: string;
      color?: string;
      type?: GoalType;
      status?: GoalStatus;
      priority?: number;
      targetDate?: Date | null;
      monthlyTargetCents?: number | null;
      linkedAccountId?: string | null;
      notes?: string | null;
    },
  ) {}
}
