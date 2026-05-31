import type { PaymentMethod } from '../entities';

export interface PaymentMethodRepository {
  save(method: PaymentMethod): Promise<PaymentMethod>;
  findById(id: string): Promise<PaymentMethod | null>;
  findByUserId(userId: string): Promise<PaymentMethod[]>;
  findDefaultByUserId(userId: string): Promise<PaymentMethod | null>;
  update(id: string, method: PaymentMethod): Promise<PaymentMethod>;
  delete(id: string): Promise<void>;
}
