export class InitializePaymentResponseDto {
  transactionId!: string;
  status!: string;
  amountCents!: number;
  checkoutUrl?: string;
  message?: string;
}
