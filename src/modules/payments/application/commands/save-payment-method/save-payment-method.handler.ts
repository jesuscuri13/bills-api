import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, BadRequestException } from '@nestjs/common';
import type { PaymentMethodRepository } from '../../../domain';
import { PaymentProvider, PaymentMethod } from '../../../domain';
import { generateId } from '@common/utils/id-generator';
import { SavePaymentMethodCommand } from './save-payment-method.command';
import { PaymentMethodDto } from '../../dto';

@CommandHandler(SavePaymentMethodCommand)
export class SavePaymentMethodHandler implements ICommandHandler<SavePaymentMethodCommand> {
  constructor(
    @Inject('PaymentMethodRepository')
    private readonly paymentMethodRepository: PaymentMethodRepository,
  ) {}

  async execute(command: SavePaymentMethodCommand): Promise<PaymentMethodDto> {
    const { userId, token, provider: providerValue, cardLast4, cardBrand, phoneNumber } = command;

    if (!token || !providerValue) {
      throw new BadRequestException('El token y el proveedor son requeridos');
    }

    const provider = PaymentProvider.create(providerValue);
    const method = PaymentMethod.create(generateId(), userId, provider, token);

    method.cardLast4 = cardLast4;
    method.cardBrand = cardBrand;
    method.phoneNumber = phoneNumber;

    const saved = await this.paymentMethodRepository.save(method);

    const dto = new PaymentMethodDto();
    dto.id = saved.id;
    dto.provider = saved.getProviderValue();
    dto.cardLast4 = saved.cardLast4;
    dto.cardBrand = saved.cardBrand;
    dto.phoneNumber = saved.phoneNumber;
    dto.isDefault = saved.isDefault;
    dto.createdAt = saved.createdAt;
    return dto;
  }
}
