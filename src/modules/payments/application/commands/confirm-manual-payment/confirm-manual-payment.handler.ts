import { CommandHandler, ICommandHandler, CommandBus } from '@nestjs/cqrs';
import { Inject, BadRequestException } from '@nestjs/common';
import { ConfirmManualPaymentCommand } from './confirm-manual-payment.command';
import { ConfirmPaymentCommand } from '../confirm-payment/confirm-payment.command';
import type { PaymentTransactionRepository } from '../../../domain';
import { PaymentTransactionNotFoundException } from '../../../domain';
import { ConfirmManualPaymentResponseDto } from '../../dto';

@CommandHandler(ConfirmManualPaymentCommand)
export class ConfirmManualPaymentHandler implements ICommandHandler<ConfirmManualPaymentCommand> {
  constructor(
    @Inject('PaymentTransactionRepository')
    private readonly paymentTransactionRepository: PaymentTransactionRepository,
    private readonly commandBus: CommandBus,
  ) {}

  async execute(command: ConfirmManualPaymentCommand): Promise<ConfirmManualPaymentResponseDto> {
    const { transactionId, approved, adminId, notes } = command;

    const transaction = await this.paymentTransactionRepository.findById(transactionId);
    if (!transaction) {
      throw new PaymentTransactionNotFoundException(transactionId);
    }

    // Validar que sea una transacción manual pendiente usando métodos de entity
    if (!transaction.isManual()) {
      throw new BadRequestException('This is not a manual payment transaction');
    }

    if (!transaction.isPending()) {
      throw new BadRequestException(`Transaction status is ${transaction.status}, expected PENDING`);
    }

    // Despachar ConfirmPaymentCommand
    const dto = new ConfirmManualPaymentResponseDto();
    dto.transactionId = transactionId;

    if (approved) {
      await this.commandBus.execute(
        new ConfirmPaymentCommand(
          transactionId,
          'COMPLETED',
          '',
          { adminId, notes, approvedAt: new Date().toISOString() },
        ),
      );
      dto.status = 'COMPLETED';
      dto.message = `Manual payment approved by admin ${adminId}`;
    } else {
      await this.commandBus.execute(
        new ConfirmPaymentCommand(
          transactionId,
          'FAILED',
          '',
          {
            adminId,
            error_message: notes || 'Payment rejected by admin',
            rejectedAt: new Date().toISOString(),
          },
        ),
      );
      dto.status = 'FAILED';
      dto.message = `Manual payment rejected by admin ${adminId}`;
    }

    return dto;
  }
}
