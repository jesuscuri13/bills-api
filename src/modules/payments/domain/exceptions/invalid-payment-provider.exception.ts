import { InvalidArgumentException } from '@common/domain/exceptions';

export class InvalidPaymentProviderException extends InvalidArgumentException {
  constructor(provider: string) {
    super(`Invalid payment provider: ${provider}`);
  }
}
