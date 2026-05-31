import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ConfirmPaymentCommand } from './confirm-payment.command';
import type { PaymentTransactionRepository } from '../../../domain';
import { PaymentCompletedEvent, PaymentFailedEvent, PaymentTransactionNotFoundException } from '../../../domain';
import { PaymentTransactionDto } from '../../dto';

@CommandHandler(ConfirmPaymentCommand)
export class ConfirmPaymentHandler implements ICommandHandler<ConfirmPaymentCommand> {
  constructor(
    @Inject('PaymentTransactionRepository')
    private readonly paymentTransactionRepository: PaymentTransactionRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: ConfirmPaymentCommand): Promise<PaymentTransactionDto> {
    const { transactionId, status, providerTransactionId, webhookData } = command;

    const transaction = await this.paymentTransactionRepository.findById(transactionId);
    if (!transaction) {
      throw new PaymentTransactionNotFoundException(transactionId);
    }

    // Actualizar usando métodos de dominio
    if (status === 'COMPLETED') {
      transaction.complete(providerTransactionId || 'unknown');
    } else if (status === 'FAILED') {
      transaction.fail((webhookData?.error_message as string) || 'Payment declined');
    }

    // Guardar cambios
    const updatedTransaction = await this.paymentTransactionRepository.update(transactionId, transaction);

    // Emitir evento según resultado
    if (transaction.isCompleted()) {
      const targetPlan = transaction.getTargetPlan() || undefined;
      this.eventBus.publish(
        new PaymentCompletedEvent(
          transactionId,
          transaction.userId,
          transaction.subscriptionId || null,
          transaction.amountCents,
          targetPlan,
        ),
      );
    } else if (transaction.isFailed()) {
      this.eventBus.publish(
        new PaymentFailedEvent(
          transactionId,
          transaction.userId,
          transaction.failureReason || 'Payment declined',
        ),
      );
    }

    const dto = new PaymentTransactionDto();
    dto.id = updatedTransaction.id;
    dto.userId = updatedTransaction.userId;
    dto.subscriptionId = updatedTransaction.subscriptionId ?? undefined;
    dto.provider = updatedTransaction.getProviderValue();
    dto.amountCents = updatedTransaction.amountCents;
    dto.currency = updatedTransaction.currency;
    dto.status = updatedTransaction.status;
    dto.providerTransactionId = updatedTransaction.providerTransactionId ?? undefined;
    dto.description = updatedTransaction.description;
    dto.failureReason = updatedTransaction.failureReason ?? undefined;
    dto.processedAt = updatedTransaction.processedAt ?? undefined;
    dto.createdAt = updatedTransaction.createdAt;
    return dto;
  }
}
