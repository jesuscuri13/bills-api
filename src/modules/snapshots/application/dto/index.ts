export interface DailySnapshotDto {
  id: string;
  workspaceId: string;
  date: string;
  totalBalanceCents: number;
  dailyDiffCents: number;
  estimatedTotalCents: number | null;
  createdAt: string;
}

export interface AccountBalanceDto {
  id: string;
  accountId: string;
  date: string;
  balanceCents: number;
  createdAt: string;
}
