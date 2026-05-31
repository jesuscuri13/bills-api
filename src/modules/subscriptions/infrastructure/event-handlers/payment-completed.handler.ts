import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { PaymentCompletedEvent } from '@modules/payments/domain/events';
import type { SubscriptionRepository } from '../../domain';
import { SubscriptionPlan, SubscriptionPlanEnum } from '../../domain';

@EventsHandler(PaymentCompletedEvent)
export class PaymentCompletedEventHandler implements IEventHandler<PaymentCompletedEvent> {
  private readonly logger = new Logger(PaymentCompletedEventHandler.name);

  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {}

  async handle(event: PaymentCompletedEvent): Promise<void> {
    const { transactionId, userId, subscriptionId, targetPlan } = event;

    if (!subscriptionId) {
      this.logger.log(`Payment completed: ${transactionId} (no linked subscription)`);
      return;
    }

    const subscription = await this.subscriptionRepository.findByUserId(userId);
    if (!subscription) {
      this.logger.error(`Subscription not found for user: ${userId}`);
      return;
    }

    if (targetPlan && Object.values(SubscriptionPlanEnum).includes(targetPlan as SubscriptionPlanEnum)) {
      subscription.plan = SubscriptionPlan.create(targetPlan);
    }

    subscription.activate();

    await this.subscriptionRepository.update(userId, subscription);

    this.logger.log(
      `Subscription activated for user ${userId} (payment ${transactionId})` +
        (targetPlan ? ` with plan ${targetPlan}` : ''),
    );
  }
}
