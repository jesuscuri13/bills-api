export class ConfirmPaymentCommand {
  constructor(
    readonly transactionId: string,
    readonly status: string,
    readonly providerTransactionId: string,
    readonly webhookData?: Record<string, unknown>,
  ) {}
}
