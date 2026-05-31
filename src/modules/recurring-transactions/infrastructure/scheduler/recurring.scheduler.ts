import { Injectable, Logger, Inject } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CommandBus } from '@nestjs/cqrs';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import { CreateTransactionCommand } from '@modules/transactions/application/commands/create-transaction/create-transaction.command';

@Injectable()
export class RecurringScheduler {
  private readonly logger = new Logger(RecurringScheduler.name);

  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    private readonly commandBus: CommandBus,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async processDue(): Promise<void> {
    const now = new Date();
    const due = await this.repo.findDue(now);

    if (due.length === 0) return;

    this.logger.log(`Processing ${due.length} due recurring transactions`);

    for (const recurring of due) {
      try {
        await this.commandBus.execute(
          new CreateTransactionCommand(
            recurring.workspaceId,
            recurring.createdById,
            recurring.nextRunAt,
            recurring.description,
            recurring.type,
            recurring.amountCents,
            recurring.accountId,
            {
              toAccountId: recurring.toAccountId ?? undefined,
              categoryId: recurring.categoryId ?? undefined,
              contactId: recurring.contactId ?? undefined,
              recurringId: recurring.id,
            },
          ),
        );

        recurring.markRun(recurring.nextRunAt);
        await this.repo.save(recurring);
      } catch (err) {
        this.logger.error(`Failed to process recurring ${recurring.id}: ${(err as Error).message}`);
      }
    }
  }
}
