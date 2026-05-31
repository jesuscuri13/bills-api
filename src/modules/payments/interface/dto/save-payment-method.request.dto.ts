import { IsString, IsOptional } from 'class-validator';

export class SavePaymentMethodRequestDto {
  @IsString()
  token: string;

  @IsString()
  provider: string;

  @IsOptional()
  @IsString()
  cardLast4?: string;

  @IsOptional()
  @IsString()
  cardBrand?: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;
}
