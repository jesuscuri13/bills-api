import { InvalidArgumentException } from '@common/domain/exceptions';

export class SubscriptionNotFoundException extends InvalidArgumentException {
  constructor(userId: string) {
    super(`Subscription not found for user ${userId}`);
  }
}
