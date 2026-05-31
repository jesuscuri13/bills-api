import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { NetWorthDto, NetWorthCurrencyBreakdownDto } from '../../dto/reports.dto';
import { GetNetWorthQuery } from './get-net-worth.query';

@QueryHandler(GetNetWorthQuery)
export class GetNetWorthHandler implements IQueryHandler<GetNetWorthQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: GetNetWorthQuery): Promise<NetWorthDto> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const accounts = await this.prisma.account.findMany({
      where: { workspaceId: query.workspaceId, isActive: true, deletedAt: null },
      select: { currencyCode: true, currentBalance: true },
    });

    // Sum balances per currency
    const byCurrency = new Map<string, number>();
    for (const acc of accounts) {
      const cents = Math.round(Number(acc.currentBalance) * 100);
      byCurrency.set(acc.currencyCode, (byCurrency.get(acc.currencyCode) ?? 0) + cents);
    }

    // Find most recent exchange rates for each non-base currency
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const breakdown: NetWorthCurrencyBreakdownDto[] = [];
    let totalCents = 0;
    let latestRateDate = today.toISOString().split('T')[0];

    for (const [currency, balanceCents] of byCurrency.entries()) {
      if (currency === query.baseCurrency) {
        breakdown.push({ currency, balanceCents, convertedCents: balanceCents, exchangeRate: null });
        totalCents += balanceCents;
        continue;
      }

      const rate = await this.prisma.exchangeRate.findFirst({
        where: {
          fromCurrency: currency,
          toCurrency: query.baseCurrency,
          date: { lte: today },
        },
        orderBy: { date: 'desc' },
      });

      if (rate) {
        const rateNum = Number(rate.rate);
        const convertedCents = Math.round(balanceCents * rateNum);
        const rateDate = rate.date.toISOString().split('T')[0];
        if (rateDate < latestRateDate) latestRateDate = rateDate;
        breakdown.push({ currency, balanceCents, convertedCents, exchangeRate: rateNum });
        totalCents += convertedCents;
      } else {
        // No rate available — include as 0 converted, still show balance
        breakdown.push({ currency, balanceCents, convertedCents: 0, exchangeRate: null });
      }
    }

    return {
      baseCurrency: query.baseCurrency,
      totalCents,
      breakdown,
      ratesDate: latestRateDate,
    };
  }
}
