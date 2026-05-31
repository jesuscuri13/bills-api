export class PaymentMethodDto {
  id!: string;
  provider!: string;
  cardLast4?: string | null;
  cardBrand?: string | null;
  phoneNumber?: string | null;
  isDefault!: boolean;
  expiresAt?: Date | null;
  createdAt!: Date;
}
