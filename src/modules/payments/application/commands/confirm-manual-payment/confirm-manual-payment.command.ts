export class ConfirmManualPaymentCommand {
  constructor(
    readonly transactionId: string,
    readonly approved: boolean,
    readonly adminId: string,
    readonly notes?: string,
  ) {}
}
