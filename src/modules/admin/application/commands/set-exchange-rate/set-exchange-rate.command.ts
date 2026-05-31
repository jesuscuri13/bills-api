export class SetExchangeRateCommand {
  constructor(
    public readonly fromCurrency: string,
    public readonly toCurrency: string,
    public readonly rate: number,
    public readonly date: string,
    public readonly source: string,
  ) {}
}
