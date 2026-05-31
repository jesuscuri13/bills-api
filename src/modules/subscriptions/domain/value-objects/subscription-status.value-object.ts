export enum SubscriptionStatusEnum {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

export class SubscriptionStatus {
  private readonly value: SubscriptionStatusEnum;

  private constructor(value: SubscriptionStatusEnum) {
    this.value = value;
  }

  static trial(): SubscriptionStatus {
    return new SubscriptionStatus(SubscriptionStatusEnum.TRIAL);
  }

  static active(): SubscriptionStatus {
    return new SubscriptionStatus(SubscriptionStatusEnum.ACTIVE);
  }

  static pastDue(): SubscriptionStatus {
    return new SubscriptionStatus(SubscriptionStatusEnum.PAST_DUE);
  }

  static cancelled(): SubscriptionStatus {
    return new SubscriptionStatus(SubscriptionStatusEnum.CANCELLED);
  }

  static expired(): SubscriptionStatus {
    return new SubscriptionStatus(SubscriptionStatusEnum.EXPIRED);
  }

  getValue(): SubscriptionStatusEnum {
    return this.value;
  }

  isActive(): boolean {
    return this.value === SubscriptionStatusEnum.ACTIVE;
  }

  isTrial(): boolean {
    return this.value === SubscriptionStatusEnum.TRIAL;
  }

  isCancelled(): boolean {
    return this.value === SubscriptionStatusEnum.CANCELLED;
  }

  equals(other: SubscriptionStatus): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
