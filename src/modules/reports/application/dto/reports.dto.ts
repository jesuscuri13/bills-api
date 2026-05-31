export class SummaryDto {
  totalIncomeCents!: number;
  totalExpenseCents!: number;
  netCents!: number;
  from!: string;
  to!: string;
}

export class CategoryBreakdownItemDto {
  categoryId!: string | null;
  categoryName!: string;
  totalCents!: number;
  percentage!: number;
}

export class CategoryBreakdownDto {
  type!: string;
  totalCents!: number;
  items!: CategoryBreakdownItemDto[];
}

export class BalanceTrendItemDto {
  date!: string;
  totalBalanceCents!: number;
}

export class NetWorthCurrencyBreakdownDto {
  currency!: string;
  balanceCents!: number;
  convertedCents!: number;
  exchangeRate!: number | null;
}

export class NetWorthDto {
  baseCurrency!: string;
  totalCents!: number;
  breakdown!: NetWorthCurrencyBreakdownDto[];
  ratesDate!: string;
}
