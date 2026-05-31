import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { AdminOverrideSubscriptionCommand } from './admin-override-subscription.command';
import type { SubscriptionRepository } from '../../../domain';
import type { PaymentTransactionRepository } from '../../../../payments/domain';
import {
  SubscriptionPlan,
  SubscriptionUpgradedEvent,
} from '../../../domain';
import { PaymentProvider, PaymentTransaction } from '../../../../payments/domain';
import { AdminOverrideResponseDto } from '../../dto';
import { generateId } from '@common/utils/id-generator';

@CommandHandler(AdminOverrideSubscriptionCommand)
export class AdminOverrideSubscriptionHandler implements ICommandHandler<AdminOverrideSubscriptionCommand> {
  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    @Inject('PaymentTransactionRepository')
    private readonly paymentTransactionRepository: PaymentTransactionRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: AdminOverrideSubscriptionCommand): Promise<AdminOverrideResponseDto> {
    const { adminId, targetUserId, planId, reason } = command;

    // Buscar suscripción del usuario objetivo
    const subscription = await this.subscriptionRepository.findByUserId(targetUserId);
    if (!subscription) {
      throw new NotFoundException('El usuario no tiene suscripción activa');
    }

    // Validar que planId sea válido
    const newPlan = SubscriptionPlan.create(planId);
    const oldPlan = subscription.getPlanValue();

    // Crear PaymentTransaction para auditoría usando entity
    const auditTransaction = PaymentTransaction.create(
      generateId(),
      targetUserId,
      PaymentProvider.manual(),
      0,
      'PEN',
      `Admin override: ${reason}`,
    );
    auditTransaction.metadata = {
      targetPlan: planId,
      adminId,
      overrideReason: reason,
      overriddenAt: new Date().toISOString(),
    };
    auditTransaction.complete('');

    await this.paymentTransactionRepository.save(auditTransaction);

    // Actualizar suscripción usando método de dominio
    subscription.upgradePlan(newPlan, 30);

    // Guardar cambios
    await this.subscriptionRepository.update(targetUserId, subscription);

    // Emitir evento
    this.eventBus.publish(
      new SubscriptionUpgradedEvent(targetUserId, oldPlan, planId),
    );

    const dto = new AdminOverrideResponseDto();
    dto.subscriptionId = subscription.id;
    dto.status = 'ACTIVE';
    dto.plan = planId;
    dto.message = `Subscription for user ${targetUserId} activated with plan ${planId} by admin`;
    return dto;
  }
}
