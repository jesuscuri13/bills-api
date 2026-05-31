import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { PaymentTransactionRepository } from '../../domain';
import { PaymentTransaction } from '../../domain';
import { Prisma } from '@prisma/client';
import type { PaymentTransaction as PrismaPaymentTransaction } from '@prisma/client';

@Injectable()
export class PaymentTransactionRepositoryImpl implements PaymentTransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(transaction: PaymentTransaction): Promise<PaymentTransaction> {
    const raw = await this.prisma.paymentTransaction.create({
      data: {
        id: transaction.id,
        userId: transaction.userId,
        subscriptionId: transaction.subscriptionId,
        paymentMethodId: transaction.paymentMethodId,
        provider: transaction.getProviderValue() as PrismaPaymentTransaction['provider'],
        amountCents: transaction.amountCents,
        currency: transaction.currency,
        status: transaction.status as PrismaPaymentTransaction['status'],
        description: transaction.description,
        providerTransactionId: transaction.providerTransactionId,
        metadata: (transaction.metadata ?? Prisma.DbNull) as Prisma.InputJsonValue,
        webhookData: (transaction.webhookData ?? Prisma.DbNull) as Prisma.InputJsonValue,
        failureReason: transaction.failureReason,
        processedAt: transaction.processedAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<PaymentTransaction | null> {
    const raw = await this.prisma.paymentTransaction.findUnique({
      where: { id },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByUserId(userId: string): Promise<PaymentTransaction[]> {
    const raw = await this.prisma.paymentTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return raw.map((r) => this.toDomain(r));
  }

  async update(id: string, transaction: PaymentTransaction): Promise<PaymentTransaction> {
    const raw = await this.prisma.paymentTransaction.update({
      where: { id },
      data: {
        status: transaction.status as PrismaPaymentTransaction['status'],
        providerTransactionId: transaction.providerTransactionId,
        webhookData: (transaction.webhookData ?? Prisma.DbNull) as Prisma.InputJsonValue,
        failureReason: transaction.failureReason,
        processedAt: transaction.processedAt,
      },
    });
    return this.toDomain(raw);
  }

  private toDomain(raw: PrismaPaymentTransaction): PaymentTransaction {
    return PaymentTransaction.createFromPersistence({
      ...raw,
      metadata: raw.metadata as Record<string, unknown> | null,
      webhookData: raw.webhookData as Record<string, unknown> | null,
    });
  }
}
