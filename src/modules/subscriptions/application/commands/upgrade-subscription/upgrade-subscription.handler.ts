import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { UpgradeSubscriptionCommand } from './upgrade-subscription.command';
import type { SubscriptionRepository } from '../../../domain';
import {
  SubscriptionPlan,
  SubscriptionUpgradedEvent,
  SubscriptionNotFoundException,
} from '../../../domain';
import { SubscriptionDto } from '../../dto';

@CommandHandler(UpgradeSubscriptionCommand)
export class UpgradeSubscriptionHandler implements ICommandHandler<UpgradeSubscriptionCommand> {
  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpgradeSubscriptionCommand): Promise<SubscriptionDto> {
    const { userId, planId } = command;

    // Obtener suscripción actual
    const subscription = await this.subscriptionRepository.findByUserId(userId);
    if (!subscription) {
      throw new SubscriptionNotFoundException(userId);
    }

    // Validar el nuevo plan
    const newPlan = SubscriptionPlan.create(planId);
    const oldPlan = subscription.getPlanValue();

    // Actualizar suscripción usando método de dominio
    subscription.upgradePlan(newPlan, 30);

    // Guardar cambios
    await this.subscriptionRepository.update(userId, subscription);

    // Emitir evento
    this.eventBus.publish(
      new SubscriptionUpgradedEvent(userId, oldPlan, planId),
    );

    // Retornar DTO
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
