import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { PaymentMethodRepository } from '../../domain';
import { PaymentMethod } from '../../domain';
import type { PaymentMethod as PrismaPaymentMethod } from '@prisma/client';

@Injectable()
export class PaymentMethodRepositoryImpl implements PaymentMethodRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(method: PaymentMethod): Promise<PaymentMethod> {
    const raw = await this.prisma.paymentMethod.create({
      data: {
        id: method.id,
        userId: method.userId,
        provider: method.getProviderValue() as PrismaPaymentMethod['provider'],
        providerTokenId: method.providerTokenId,
        cardLast4: method.cardLast4,
        cardBrand: method.cardBrand,
        phoneNumber: method.phoneNumber,
        isDefault: method.isDefault,
        expiresAt: method.expiresAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<PaymentMethod | null> {
    const raw = await this.prisma.paymentMethod.findUnique({
      where: { id },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByUserId(userId: string): Promise<PaymentMethod[]> {
    const raw = await this.prisma.paymentMethod.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return raw.map((r) => this.toDomain(r));
  }

  async findDefaultByUserId(userId: string): Promise<PaymentMethod | null> {
    const raw = await this.prisma.paymentMethod.findFirst({
      where: { userId, isDefault: true, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async update(id: string, method: PaymentMethod): Promise<PaymentMethod> {
    const raw = await this.prisma.paymentMethod.update({
      where: { id },
      data: {
        provider: method.getProviderValue() as PrismaPaymentMethod['provider'],
        cardLast4: method.cardLast4,
        cardBrand: method.cardBrand,
        phoneNumber: method.phoneNumber,
        isDefault: method.isDefault,
        expiresAt: method.expiresAt,
      },
    });
    return this.toDomain(raw);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.paymentMethod.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private toDomain(raw: PrismaPaymentMethod): PaymentMethod {
    return PaymentMethod.createFromPersistence(raw);
  }
}
