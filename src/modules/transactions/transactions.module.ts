import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { ContactsModule } from '@modules/contacts/contacts.module';
import { CommonModule } from '@common/common.module';
import { TransactionsController } from './interface';
import {
  CreateTransactionHandler,
  DeleteTransactionHandler,
  EditTransactionHandler,
  GetTransactionHandler,
  GetTransactionsHandler,
  GetSuggestionsHandler,
} from './application';
import { TransactionRepositoryImpl } from './infrastructure';
import { TransactionExceptionFilter } from './interface/filters/transaction-exception.filter';

const commandHandlers = [CreateTransactionHandler, DeleteTransactionHandler, EditTransactionHandler];
const queryHandlers = [GetTransactionHandler, GetTransactionsHandler, GetSuggestionsHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule, AccountsModule, ContactsModule],
  controllers: [TransactionsController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    {
      provide: 'ITransactionRepository',
      useClass: TransactionRepositoryImpl,
    },
    {
      provide: APP_FILTER,
      useClass: TransactionExceptionFilter,
    },
  ],
  exports: ['ITransactionRepository'],
})
export class TransactionsModule {}
