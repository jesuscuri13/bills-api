import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CommonModule } from '@common/common.module';
import { AuthModule } from '@modules/auth/auth.module';
import { PaymentsModule } from '@modules/payments/payments.module';
import {
  UpgradeSubscriptionHandler,
  GetSubscriptionHandler,
  ListPlansHandler,
  RequestUpgradeHandler,
  AdminOverrideSubscriptionHandler,
} from './application';
import { SubscriptionsController } from './interface';
import {
  SubscriptionRepositoryImpl,
  PaymentCompletedEventHandler,
  PaymentFailedEventHandler,
} from './infrastructure';

const commandHandlers = [
  UpgradeSubscriptionHandler,
  RequestUpgradeHandler,
  AdminOverrideSubscriptionHandler,
];
const queryHandlers = [GetSubscriptionHandler, ListPlansHandler];
const eventHandlers = [PaymentCompletedEventHandler, PaymentFailedEventHandler];
const repositories = [
  {
    provide: 'SubscriptionRepository',
    useClass: SubscriptionRepositoryImpl,
  },
];

@Module({
  imports: [CqrsModule, CommonModule, AuthModule, PaymentsModule],
  controllers: [SubscriptionsController],
  providers: [...commandHandlers, ...queryHandlers, ...eventHandlers, ...repositories],
  exports: ['SubscriptionRepository'],
})
export class SubscriptionsModule {}
