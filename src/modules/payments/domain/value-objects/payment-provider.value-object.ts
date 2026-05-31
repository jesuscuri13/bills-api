import { InvalidPaymentProviderException } from '../exceptions';

export enum PaymentProviderEnum {
  CULQI = 'CULQI',
  NIUBIZ = 'NIUBIZ',
  MANUAL = 'MANUAL',
}

export class PaymentProvider {
  private readonly value: PaymentProviderEnum;

  private constructor(value: PaymentProviderEnum) {
    this.value = value;
  }

  static create(provider: string): PaymentProvider {
    if (!Object.values(PaymentProviderEnum).includes(provider as PaymentProviderEnum)) {
      throw new InvalidPaymentProviderException(provider);
    }
    return new PaymentProvider(provider as PaymentProviderEnum);
  }

  static culqi(): PaymentProvider {
    return new PaymentProvider(PaymentProviderEnum.CULQI);
  }

  static niubiz(): PaymentProvider {
    return new PaymentProvider(PaymentProviderEnum.NIUBIZ);
  }

  static manual(): PaymentProvider {
    return new PaymentProvider(PaymentProviderEnum.MANUAL);
  }

  getValue(): PaymentProviderEnum {
    return this.value;
  }

  equals(other: PaymentProvider): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
