export class SubscriptionDto {
  id!: string;
  userId!: string;
  plan!: string;
  status!: string;
  trialEndsAt?: Date | null;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelledAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
