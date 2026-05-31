export class SubscriptionUpgradedEvent {
  constructor(
    readonly userId: string,
    readonly fromPlan: string,
    readonly toPlan: string,
    readonly timestamp: Date = new Date(),
  ) {}
}
