export enum PaymentStatusEnum {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED',
}

export class PaymentStatus {
  private readonly value: PaymentStatusEnum;

  private constructor(value: PaymentStatusEnum) {
    this.value = value;
  }

  static create(status: string): PaymentStatus {
    if (!Object.values(PaymentStatusEnum).includes(status as PaymentStatusEnum)) {
      throw new Error(`Invalid payment status: ${status}`);
    }
    return new PaymentStatus(status as PaymentStatusEnum);
  }

  static pending(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.PENDING);
  }

  static processing(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.PROCESSING);
  }

  static completed(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.COMPLETED);
  }

  static failed(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.FAILED);
  }

  static refunded(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.REFUNDED);
  }

  static cancelled(): PaymentStatus {
    return new PaymentStatus(PaymentStatusEnum.CANCELLED);
  }

  getValue(): PaymentStatusEnum {
    return this.value;
  }

  isCompleted(): boolean {
    return this.value === PaymentStatusEnum.COMPLETED;
  }

  isFailed(): boolean {
    return this.value === PaymentStatusEnum.FAILED;
  }

  isPending(): boolean {
    return this.value === PaymentStatusEnum.PENDING;
  }

  isProcessing(): boolean {
    return this.value === PaymentStatusEnum.PROCESSING;
  }

  equals(other: PaymentStatus): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
