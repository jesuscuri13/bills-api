import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PrismaService } from '@common/infrastructure/prisma';
import { SetExchangeRateCommand } from './set-exchange-rate.command';

@CommandHandler(SetExchangeRateCommand)
export class SetExchangeRateHandler implements ICommandHandler<SetExchangeRateCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(cmd: SetExchangeRateCommand) {
    const date = new Date(cmd.date);
    date.setUTCHours(0, 0, 0, 0);

    const record = await this.prisma.exchangeRate.upsert({
      where: { fromCurrency_toCurrency_date: { fromCurrency: cmd.fromCurrency, toCurrency: cmd.toCurrency, date } },
      create: { fromCurrency: cmd.fromCurrency, toCurrency: cmd.toCurrency, rate: cmd.rate, date, source: cmd.source },
      update: { rate: cmd.rate, source: cmd.source },
    });

    return {
      id: record.id,
      fromCurrency: record.fromCurrency,
      toCurrency: record.toCurrency,
      rate: Number(record.rate),
      date: record.date.toISOString().split('T')[0],
      source: record.source,
      createdAt: record.createdAt,
    };
  }
}
