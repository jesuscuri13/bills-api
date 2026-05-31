import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { GetSubscriptionQuery } from './get-subscription.query';
import type { SubscriptionRepository } from '../../../domain';
import { SubscriptionNotFoundException } from '../../../domain';
import { SubscriptionDto } from '../../dto';

@QueryHandler(GetSubscriptionQuery)
export class GetSubscriptionHandler implements IQueryHandler<GetSubscriptionQuery> {
  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {}

  async execute(query: GetSubscriptionQuery): Promise<SubscriptionDto> {
    const subscription = await this.subscriptionRepository.findByUserId(query.userId);
    if (!subscription) {
      throw new SubscriptionNotFoundException(query.userId);
    }

    const dto = new SubscriptionDto();
    dto.id = subscription.id;
    dto.userId = subscription.userId;
    dto.plan = subscription.getPlanValue();
    dto.status = subscription.getStatusValue();
    dto.trialEndsAt = subscription.trialEndsAt;
    dto.currentPeriodStart = subscription.currentPeriodStart;
    dto.currentPeriodEnd = subscription.currentPeriodEnd;
    dto.cancelledAt = subscription.cancelledAt;
    dto.createdAt = subscription.createdAt;
    dto.updatedAt = subscription.updatedAt;

    return dto;
  }
}
