import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { CommonModule } from '@common/common.module';
import { AuthModule } from '@modules/auth/auth.module';
import {
  InitializePaymentHandler,
  ConfirmPaymentHandler,
  ConfirmManualPaymentHandler,
  SavePaymentMethodHandler,
  GetPaymentMethodsHandler,
} from './application';
import { PaymentTransactionRepositoryImpl, PaymentMethodRepositoryImpl, CulqiService } from './infrastructure';
import { PaymentsController } from './interface';

const commandHandlers = [
  InitializePaymentHandler,
  ConfirmPaymentHandler,
  ConfirmManualPaymentHandler,
  SavePaymentMethodHandler,
];
const queryHandlers = [GetPaymentMethodsHandler];
const repositories = [
  {
    provide: 'PaymentTransactionRepository',
    useClass: PaymentTransactionRepositoryImpl,
  },
  {
    provide: 'PaymentMethodRepository',
    useClass: PaymentMethodRepositoryImpl,
  },
];
const services = [CulqiService];

@Module({
  imports: [CqrsModule, CommonModule, ConfigModule, AuthModule],
  controllers: [PaymentsController],
  providers: [...commandHandlers, ...queryHandlers, ...repositories, ...services],
  exports: ['PaymentTransactionRepository', 'PaymentMethodRepository', CulqiService],
})
export class PaymentsModule {}
