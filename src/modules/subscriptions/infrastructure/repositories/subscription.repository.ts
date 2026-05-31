import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { SubscriptionRepository } from '../../domain';
import { Subscription } from '../../domain';
import type { Subscription as PrismaSubscription } from '@prisma/client';

@Injectable()
export class SubscriptionRepositoryImpl implements SubscriptionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string): Promise<Subscription | null> {
    const raw = await this.prisma.subscription.findUnique({
      where: { userId },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async save(subscription: Subscription): Promise<Subscription> {
    const raw = await this.prisma.subscription.create({
      data: {
        id: subscription.id,
        userId: subscription.userId,
        plan: subscription.getPlanValue() as PrismaSubscription['plan'],
        status: subscription.getStatusValue() as PrismaSubscription['status'],
        trialEndsAt: subscription.trialEndsAt,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelledAt: subscription.cancelledAt,
      },
    });
    return this.toDomain(raw);
  }

  async update(userId: string, subscription: Subscription): Promise<Subscription> {
    const raw = await this.prisma.subscription.update({
      where: { userId },
      data: {
        plan: subscription.getPlanValue() as PrismaSubscription['plan'],
        status: subscription.getStatusValue() as PrismaSubscription['status'],
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelledAt: subscription.cancelledAt,
      },
    });
    return this.toDomain(raw);
  }

  private toDomain(raw: PrismaSubscription): Subscription {
    return Subscription.createFromPersistence(raw);
  }
}
