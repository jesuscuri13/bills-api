export class SubscriptionCreatedEvent {
  constructor(
    readonly userId: string,
    readonly plan: string,
    readonly status: string,
    readonly timestamp: Date = new Date(),
  ) {}
}
