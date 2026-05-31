import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { PaymentFailedEvent } from '@modules/payments/domain/events';
import type { SubscriptionRepository } from '../../domain';

@EventsHandler(PaymentFailedEvent)
export class PaymentFailedEventHandler implements IEventHandler<PaymentFailedEvent> {
  private readonly logger = new Logger(PaymentFailedEventHandler.name);

  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {}

  async handle(event: PaymentFailedEvent): Promise<void> {
    const { transactionId, userId, reason } = event;

    const subscription = await this.subscriptionRepository.findByUserId(userId);
    if (!subscription) {
      this.logger.log(`No subscription found for user: ${userId}`);
      return;
    }

    subscription.markAsPastDue();

    await this.subscriptionRepository.update(userId, subscription);

    this.logger.log(`Subscription marked as PAST_DUE for user ${userId} (payment ${transactionId}, reason: ${reason})`);
  }
}
