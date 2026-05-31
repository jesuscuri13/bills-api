import { InvalidArgumentException } from '@common/domain/exceptions';

export class PaymentTransactionNotFoundException extends InvalidArgumentException {
  constructor(transactionId: string) {
    super(`Payment transaction not found: ${transactionId}`);
  }
}
