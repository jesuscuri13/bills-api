import { SubscriptionPlan, SubscriptionStatus } from '../value-objects';

export interface SubscriptionPersistenceProps {
  id: string;
  userId: string;
  plan: string;
  status: string;
  trialEndsAt?: Date | null;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Subscription {
  id!: string;
  userId!: string;
  plan!: SubscriptionPlan;
  status!: SubscriptionStatus;
  trialEndsAt?: Date | null;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelledAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  private constructor() { }

  static create(
    id: string,
    userId: string,
    plan: SubscriptionPlan = SubscriptionPlan.free(),
    status: SubscriptionStatus = SubscriptionStatus.active(),
  ): Subscription {
    const subscription = new Subscription();
    subscription.id = id;
    subscription.userId = userId;
    subscription.plan = plan;
    subscription.status = status;
    subscription.currentPeriodStart = new Date();
    subscription.currentPeriodEnd = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000,
    );
    subscription.createdAt = new Date();
    subscription.updatedAt = new Date();
    return subscription;
  }

  static createFromPersistence(props: SubscriptionPersistenceProps): Subscription {
    const subscription = new Subscription();
    subscription.id = props.id;
    subscription.userId = props.userId;
    subscription.plan = SubscriptionPlan.create(props.plan);
    // Map the status string to the correct VO
    switch (props.status) {
      case 'TRIAL':
        subscription.status = SubscriptionStatus.trial();
        break;
      case 'ACTIVE':
        subscription.status = SubscriptionStatus.active();
        break;
      case 'PAST_DUE':
        subscription.status = SubscriptionStatus.pastDue();
        break;
      case 'CANCELLED':
        subscription.status = SubscriptionStatus.cancelled();
        break;
      case 'EXPIRED':
        subscription.status = SubscriptionStatus.expired();
        break;
      default:
        subscription.status = SubscriptionStatus.active();
    }
    subscription.trialEndsAt = props.trialEndsAt;
    subscription.currentPeriodStart = props.currentPeriodStart;
    subscription.currentPeriodEnd = props.currentPeriodEnd;
    subscription.cancelledAt = props.cancelledAt;
    subscription.createdAt = props.createdAt;
    subscription.updatedAt = props.updatedAt;
    return subscription;
  }

  upgradePlan(newPlan: SubscriptionPlan, periodDays = 30): void {
    this.plan = newPlan;
    this.status = SubscriptionStatus.active();
    this.currentPeriodStart = new Date();
    this.currentPeriodEnd = new Date(
      Date.now() + periodDays * 24 * 60 * 60 * 1000,
    );
    this.updatedAt = new Date();
  }

  cancel(): void {
    this.status = SubscriptionStatus.cancelled();
    this.cancelledAt = new Date();
    this.updatedAt = new Date();
  }

  activate(): void {
    this.status = SubscriptionStatus.active();
    this.currentPeriodStart = new Date();
    this.currentPeriodEnd = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000,
    );
    this.cancelledAt = null;
    this.updatedAt = new Date();
  }

  markAsPastDue(): void {
    this.status = SubscriptionStatus.pastDue();
    this.updatedAt = new Date();
  }

  getPlanValue(): string {
    return this.plan.getValue();
  }

  getStatusValue(): string {
    return this.status.getValue();
  }
}
