import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER } from '@nestjs/core';
import { CommonModule } from '@common/common.module';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { TransactionsModule } from '@modules/transactions/transactions.module';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';
import { RecurringTransactionRepositoryImpl } from './infrastructure/repositories/recurring-transaction.repository';
import { RecurringScheduler } from './infrastructure/scheduler/recurring.scheduler';
import { RecurringTransactionsController } from './interface/controllers/recurring-transactions.controller';
import { RecurringExceptionFilter } from './interface/filters/recurring-exception.filter';
import { CreateRecurringHandler } from './application/commands/create-recurring/create-recurring.handler';
import { UpdateRecurringHandler } from './application/commands/update-recurring/update-recurring.handler';
import { DeleteRecurringHandler } from './application/commands/delete-recurring/delete-recurring.handler';
import { ListRecurringHandler } from './application/queries/list-recurring/list-recurring.handler';
import { GetRecurringHandler } from './application/queries/get-recurring/get-recurring.handler';

const commandHandlers = [CreateRecurringHandler, UpdateRecurringHandler, DeleteRecurringHandler];
const queryHandlers = [ListRecurringHandler, GetRecurringHandler];

@Module({
  imports: [
    CqrsModule,
    ScheduleModule.forRoot(),
    CommonModule,
    WorkspacesModule,
    AccountsModule,
    TransactionsModule,
    SubscriptionsModule,
  ],
  controllers: [RecurringTransactionsController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    RecurringScheduler,
    { provide: 'IRecurringTransactionRepository', useClass: RecurringTransactionRepositoryImpl },
    { provide: APP_FILTER, useClass: RecurringExceptionFilter },
  ],
})
export class RecurringTransactionsModule {}
