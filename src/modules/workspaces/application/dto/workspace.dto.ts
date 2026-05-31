export class WorkspaceDto {
  id!: string;
  name!: string;
  currency!: string;
  description?: string;
  isActive!: boolean;
  weekendMultiplier!: number;
  monthlyBudgetCents!: number | null;
  setupCompletedAt!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
}
