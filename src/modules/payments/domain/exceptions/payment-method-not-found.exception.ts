import { InvalidArgumentException } from '@common/domain/exceptions';

export class PaymentMethodNotFoundException extends InvalidArgumentException {
  constructor(paymentMethodId: string) {
    super(`Payment method not found: ${paymentMethodId}`);
  }
}
