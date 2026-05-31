export class MilestoneDto {
  id!: string;
  workspaceId!: string;
  description!: string;
  amountCents!: number;
  targetDate!: Date;
  accountId?: string | null;
  categoryId?: string | null;
  createdById!: string;
  isPaid!: boolean;
  paidAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}

export class SafeToSpendDto {
  dailyAllowanceCents!: number;
  currentBalanceCents!: number;
  pendingMilestonesCents!: number;
  availableBalanceCents!: number;
  remainingDays!: number;
  weightedRemainingDays!: number;
  baseCurrency!: string;
}
