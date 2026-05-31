import type { Subscription } from '../entities';

export interface SubscriptionRepository {
  findByUserId(userId: string): Promise<Subscription | null>;
  save(subscription: Subscription): Promise<Subscription>;
  update(userId: string, subscription: Subscription): Promise<Subscription>;
}
