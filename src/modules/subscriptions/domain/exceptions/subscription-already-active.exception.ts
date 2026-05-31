import { InvalidArgumentException } from '@common/domain/exceptions';

export class SubscriptionAlreadyActiveException extends InvalidArgumentException {
  constructor(userId: string) {
    super(`User ${userId} already has an active subscription`);
  }
}
