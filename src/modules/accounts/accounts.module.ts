import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';
import { CommonModule } from '@common/common.module';
import { AccountsController } from './interface';
import {
  CreateAccountHandler,
  UpdateAccountHandler,
  ArchiveAccountHandler,
  GetAccountHandler,
  GetAccountsHandler,
} from './application';
import { AccountRepositoryImpl } from './infrastructure';
import { AccountExceptionFilter } from './interface/filters/account-exception.filter';

const commandHandlers = [CreateAccountHandler, UpdateAccountHandler, ArchiveAccountHandler];
const queryHandlers = [GetAccountHandler, GetAccountsHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule, SubscriptionsModule],
  controllers: [AccountsController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    {
      provide: 'IAccountRepository',
      useClass: AccountRepositoryImpl,
    },
    {
      provide: APP_FILTER,
      useClass: AccountExceptionFilter,
    },
  ],
  exports: ['IAccountRepository'],
})
export class AccountsModule {}
