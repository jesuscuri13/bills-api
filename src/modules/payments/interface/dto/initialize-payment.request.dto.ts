import { IsString, IsOptional, IsIn } from 'class-validator';

export class InitializePaymentRequestDto {
  @IsString()
  @IsIn(['FREE', 'BASIC', 'PRO'])
  planId: string;

  @IsOptional()
  @IsString()
  paymentMethodId?: string;
}
