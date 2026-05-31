import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InitializePaymentCommand } from './initialize-payment.command';
import type { PaymentTransactionRepository, PaymentMethodRepository } from '../../../domain';
import { PaymentProvider, PaymentTransaction, PaymentMethodNotFoundException } from '../../../domain';
import { CulqiService } from '../../../infrastructure/culqi';
import { PlanNotFoundException } from '@modules/subscriptions/domain/exceptions';
import { InitializePaymentResponseDto } from '../../dto';
import { PrismaService } from '@common/infrastructure/prisma';
import type { SubscriptionPlan } from '@prisma/client';
import { generateId } from '@common/utils/id-generator';

@CommandHandler(InitializePaymentCommand)
export class InitializePaymentHandler implements ICommandHandler<InitializePaymentCommand> {
  private readonly logger = new Logger(InitializePaymentHandler.name);

  constructor(
    @Inject('PaymentTransactionRepository')
    private readonly paymentTransactionRepository: PaymentTransactionRepository,
    @Inject('PaymentMethodRepository')
    private readonly paymentMethodRepository: PaymentMethodRepository,
    private readonly culqiService: CulqiService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: InitializePaymentCommand): Promise<InitializePaymentResponseDto> {
    const { userId, userEmail, planId, paymentMethodId } = command;

    const planConfig = await this.prisma.planConfig.findUnique({
      where: { plan: planId as SubscriptionPlan },
    });

    if (!planConfig) {
      throw new PlanNotFoundException(planId);
    }

    const transaction = PaymentTransaction.create(
      generateId(),
      userId,
      PaymentProvider.culqi(),
      planConfig.monthlyPriceCents,
      'PEN',
      `Upgrade to ${planId} plan`,
    );

    const savedTransaction = await this.paymentTransactionRepository.save(transaction);

    const dto = new InitializePaymentResponseDto();
    dto.transactionId = savedTransaction.id;
    dto.amountCents = planConfig.monthlyPriceCents;

    if (paymentMethodId) {
      const method = await this.paymentMethodRepository.findById(paymentMethodId);
      if (!method) {
        throw new PaymentMethodNotFoundException(paymentMethodId);
      }
      dto.status = 'PROCESSING';
      dto.message = 'Processing payment with saved method...';
      return dto;
    }

    try {
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? '';
      const checkoutResponse = await this.culqiService.createCheckout({
        amount: planConfig.monthlyPriceCents,
        currency: 'PEN',
        description: `Upgrade to ${planId} plan`,
        order_id: savedTransaction.id,
        client_details: { email: userEmail },
        return_url: `${frontendUrl}/payments/confirm`,
      });

      dto.status = 'PENDING_CHECKOUT';
      dto.checkoutUrl = checkoutResponse.checkout_url;
      return dto;
    } catch (error) {
      this.logger.warn(`Culqi unavailable, falling back to manual payment: ${error}`);
      dto.status = 'PENDING_REVIEW';
      dto.message = 'Culqi is not available. Please use manual payment. Contact support for transfer details.';
      return dto;
    }
  }
}
