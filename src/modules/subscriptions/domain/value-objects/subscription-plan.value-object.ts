import { InvalidPlanException } from '../exceptions';

export enum SubscriptionPlanEnum {
  FREE = 'FREE',
  BASIC = 'BASIC',
  PRO = 'PRO',
}

export class SubscriptionPlan {
  private readonly value: SubscriptionPlanEnum;

  private constructor(value: SubscriptionPlanEnum) {
    this.value = value;
  }

  static create(plan: string): SubscriptionPlan {
    if (!Object.values(SubscriptionPlanEnum).includes(plan as SubscriptionPlanEnum)) {
      throw new InvalidPlanException(plan);
    }
    return new SubscriptionPlan(plan as SubscriptionPlanEnum);
  }

  static free(): SubscriptionPlan {
    return new SubscriptionPlan(SubscriptionPlanEnum.FREE);
  }

  static basic(): SubscriptionPlan {
    return new SubscriptionPlan(SubscriptionPlanEnum.BASIC);
  }

  static pro(): SubscriptionPlan {
    return new SubscriptionPlan(SubscriptionPlanEnum.PRO);
  }

  getValue(): SubscriptionPlanEnum {
    return this.value;
  }

  equals(other: SubscriptionPlan): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
