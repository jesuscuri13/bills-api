import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CommonModule } from '@common/common.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AdminController } from './interface/admin.controller';
import {
  ListUsersHandler,
  ListSubscriptionsHandler,
  ListAdminPlansHandler,
  UpdatePlanHandler,
  ListExchangeRatesHandler,
  SetExchangeRateHandler,
} from './application';

const queryHandlers = [ListUsersHandler, ListSubscriptionsHandler, ListAdminPlansHandler, ListExchangeRatesHandler];
const commandHandlers = [UpdatePlanHandler, SetExchangeRateHandler];

@Module({
  imports: [CqrsModule, CommonModule, AuthModule],
  controllers: [AdminController],
  providers: [...queryHandlers, ...commandHandlers],
})
export class AdminModule {}
