export class BudgetStatusDto {
  monthlyBudgetCents!: number;
  spentThisMonthCents!: number;
  remainingMonthCents!: number;
  dailyBudgetCents!: number;
  spentTodayCents!: number;
  deltaToday!: number;
  spentYesterdayCents!: number;
  deltaYesterday!: number;
  projectedMonthlyCents!: number;
  percentUsed!: number;
  daysInMonth!: number;
  dayOfMonth!: number;
}
