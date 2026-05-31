export class SavePaymentMethodCommand {
  constructor(
    readonly userId: string,
    readonly token: string,
    readonly provider: string,
    readonly cardLast4?: string,
    readonly cardBrand?: string,
    readonly phoneNumber?: string,
  ) {}
}
