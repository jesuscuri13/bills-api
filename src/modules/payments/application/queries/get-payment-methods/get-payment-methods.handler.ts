import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { PaymentMethodRepository } from '../../../domain';
import { GetPaymentMethodsQuery } from './get-payment-methods.query';
import { PaymentMethodDto } from '../../dto';

@QueryHandler(GetPaymentMethodsQuery)
export class GetPaymentMethodsHandler implements IQueryHandler<GetPaymentMethodsQuery> {
  constructor(
    @Inject('PaymentMethodRepository')
    private readonly paymentMethodRepository: PaymentMethodRepository,
  ) {}

  async execute(query: GetPaymentMethodsQuery): Promise<PaymentMethodDto[]> {
    const methods = await this.paymentMethodRepository.findByUserId(query.userId);

    return methods.map((m) => {
      const dto = new PaymentMethodDto();
      dto.id = m.id;
      dto.provider = m.getProviderValue();
      dto.cardLast4 = m.cardLast4;
      dto.cardBrand = m.cardBrand;
      dto.phoneNumber = m.phoneNumber;
      dto.isDefault = m.isDefault;
      dto.expiresAt = m.expiresAt;
      dto.createdAt = m.createdAt;
      return dto;
    });
  }
}
