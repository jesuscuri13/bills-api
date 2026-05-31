export class AdminOverrideSubscriptionCommand {
  constructor(
    readonly adminId: string,
    readonly targetUserId: string,
    readonly planId: string,
    readonly reason: string,
  ) {}
}
