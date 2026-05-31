export class RequestUpgradeCommand {
  constructor(
    readonly userId: string,
    readonly planId: string,
    readonly referenceCode?: string,
    readonly bankName?: string,
  ) {}
}
