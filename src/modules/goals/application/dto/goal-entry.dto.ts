export class GoalEntryDto {
  id!: string;
  goalId!: string;
  amountCents!: number;
  date!: string;
  note!: string | null;
  sourceAccountId!: string | null;
  createdAt!: Date;
}
