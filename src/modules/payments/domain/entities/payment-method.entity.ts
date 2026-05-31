import { PaymentProvider } from '../value-objects';

export interface PaymentMethodPersistenceProps {
  id: string;
  userId: string;
  provider: string;
  providerTokenId: string;
  cardLast4?: string | null;
  cardBrand?: string | null;
  phoneNumber?: string | null;
  isDefault: boolean;
  expiresAt?: Date | null;
  createdAt: Date;
}

export class PaymentMethod {
  id: string;
  userId: string;
  provider: PaymentProvider;
  providerTokenId: string;
  cardLast4?: string | null;
  cardBrand?: string | null;
  phoneNumber?: string | null;
  isDefault: boolean;
  expiresAt?: Date | null;
  createdAt: Date;

  private constructor() {}

  static create(
    id: string,
    userId: string,
    provider: PaymentProvider,
    providerTokenId: string,
  ): PaymentMethod {
    const method = new PaymentMethod();
    method.id = id;
    method.userId = userId;
    method.provider = provider;
    method.providerTokenId = providerTokenId;
    method.isDefault = false;
    method.createdAt = new Date();
    return method;
  }

  static createFromPersistence(props: PaymentMethodPersistenceProps): PaymentMethod {
    const method = new PaymentMethod();
    method.id = props.id;
    method.userId = props.userId;
    method.provider = PaymentProvider.create(props.provider);
    method.providerTokenId = props.providerTokenId;
    method.cardLast4 = props.cardLast4;
    method.cardBrand = props.cardBrand;
    method.phoneNumber = props.phoneNumber;
    method.isDefault = props.isDefault;
    method.expiresAt = props.expiresAt;
    method.createdAt = props.createdAt;
    return method;
  }

  setAsDefault(): void {
    this.isDefault = true;
  }

  isExpired(): boolean {
    if (!this.expiresAt) {
      return false;
    }
    return this.expiresAt < new Date();
  }

  getProviderValue(): string {
    return this.provider.getValue();
  }
}
