export class ListExchangeRatesQuery {
  constructor(
    public readonly fromCurrency?: string,
    public readonly toCurrency?: string,
    public readonly limit = 50,
  ) {}
}
