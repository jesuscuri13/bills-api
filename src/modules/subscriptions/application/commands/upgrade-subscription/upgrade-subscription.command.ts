export class UpgradeSubscriptionCommand {
  constructor(
    readonly userId: string,
    readonly planId: string,
  ) {}
}
