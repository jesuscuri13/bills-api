import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '@common/infrastructure/prisma';
import { ListExchangeRatesQuery } from './list-exchange-rates.query';

@QueryHandler(ListExchangeRatesQuery)
export class ListExchangeRatesHandler implements IQueryHandler<ListExchangeRatesQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListExchangeRatesQuery) {
    const rates = await this.prisma.exchangeRate.findMany({
      where: {
        ...(query.fromCurrency ? { fromCurrency: query.fromCurrency } : {}),
        ...(query.toCurrency ? { toCurrency: query.toCurrency } : {}),
      },
      orderBy: [{ date: 'desc' }, { fromCurrency: 'asc' }],
      take: query.limit,
    });

    return rates.map((r) => ({
      id: r.id,
      fromCurrency: r.fromCurrency,
      toCurrency: r.toCurrency,
      rate: Number(r.rate),
      date: r.date.toISOString().split('T')[0],
      source: r.source,
      createdAt: r.createdAt,
    }));
  }
}
