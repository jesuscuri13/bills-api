export class InitializePaymentCommand {
  constructor(
    readonly userId: string,
    readonly userEmail: string,
    readonly planId: string,
    readonly paymentMethodId?: string,
  ) {}
}
