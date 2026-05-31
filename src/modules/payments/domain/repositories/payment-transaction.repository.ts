import type { PaymentTransaction } from '../entities';

export interface PaymentTransactionRepository {
  save(transaction: PaymentTransaction): Promise<PaymentTransaction>;
  findById(id: string): Promise<PaymentTransaction | null>;
  findByUserId(userId: string): Promise<PaymentTransaction[]>;
  update(id: string, transaction: PaymentTransaction): Promise<PaymentTransaction>;
}
