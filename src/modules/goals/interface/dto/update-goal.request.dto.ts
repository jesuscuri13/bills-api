import { IsString, IsNotEmpty, IsInt, IsPositive, IsOptional, IsIn, IsDateString, Min, Max } from 'class-validator';
import type { GoalType, GoalStatus } from '@modules/goals/domain';

const GOAL_TYPES: GoalType[] = ['VACATION', 'EMERGENCY_FUND', 'PURCHASE', 'EDUCATION', 'DEBT_PAYOFF', 'NET_WORTH', 'RETIREMENT', 'CUSTOM'];
const GOAL_STATUSES: GoalStatus[] = ['ACTIVE', 'PAUSED', 'COMPLETED', 'ABANDONED'];

export class UpdateGoalRequestDto {
  @IsOptional() @IsString() @IsNotEmpty()
  name?: string;

  @IsOptional() @IsInt() @IsPositive()
  targetAmountCents?: number;

  @IsOptional() @IsString()
  emoji?: string | null;

  @IsOptional() @IsString()
  color?: string | null;

  @IsOptional() @IsIn(GOAL_TYPES)
  type?: GoalType;

  @IsOptional() @IsIn(GOAL_STATUSES)
  status?: GoalStatus;

  @IsOptional() @IsInt() @Min(0) @Max(9999)
  priority?: number;

  @IsOptional() @IsDateString()
  targetDate?: string | null;

  @IsOptional() @IsInt() @IsPositive()
  monthlyTargetCents?: number | null;

  @IsOptional() @IsString()
  notes?: string | null;
}
