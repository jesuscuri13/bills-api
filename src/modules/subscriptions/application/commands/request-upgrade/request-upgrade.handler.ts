import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { RequestUpgradeCommand } from './request-upgrade.command';
import type { SubscriptionRepository } from '../../../domain';
import { SubscriptionPlan, SubscriptionNotFoundException, PlanNotFoundException } from '../../../domain';
import type { PaymentTransactionRepository } from '../../../../payments/domain';
import { PaymentProvider, PaymentTransaction } from '../../../../payments/domain';
import { RequestUpgradeResponseDto } from '../../dto';
import { PrismaService } from '@common/infrastructure/prisma';
import { generateId } from '@common/utils/id-generator';
import type { Subscription as PrismaSubscription } from '@prisma/client';

@CommandHandler(RequestUpgradeCommand)
export class RequestUpgradeHandler implements ICommandHandler<RequestUpgradeCommand> {
  constructor(
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    @Inject('PaymentTransactionRepository')
    private readonly paymentTransactionRepository: PaymentTransactionRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(command: RequestUpgradeCommand): Promise<RequestUpgradeResponseDto> {
    const { userId, planId, referenceCode, bankName } = command;

    const subscription = await this.subscriptionRepository.findByUserId(userId);
    if (!subscription) {
      throw new SubscriptionNotFoundException(userId);
    }

    SubscriptionPlan.create(planId);

    const planConfig = await this.prisma.planConfig.findUnique({
      where: { plan: planId as PrismaSubscription['plan'] },
    });

    if (!planConfig) {
      throw new PlanNotFoundException(planId);
    }

    const transaction = PaymentTransaction.create(
      generateId(),
      userId,
      PaymentProvider.manual(),
      planConfig.monthlyPriceCents,
      'PEN',
      `Upgrade to ${planId} plan`,
    );
    transaction.metadata = {
      targetPlan: planId,
      referenceCode,
      bankName,
      requestedAt: new Date().toISOString(),
    };

    const savedTransaction = await this.paymentTransactionRepository.save(transaction);

    const dto = new RequestUpgradeResponseDto();
    dto.transactionId = savedTransaction.id;
    dto.status = 'PENDING_REVIEW';
    dto.message = 'Your payment is being reviewed. The amount to transfer is shown above.';
    dto.amount = planConfig.monthlyPriceCents / 100;
    dto.currency = 'PEN';
    return dto;
  }
}
