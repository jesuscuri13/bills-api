import { IsString, IsNumber, IsPositive, IsDateString, IsOptional, Length } from 'class-validator';

export class SetExchangeRateDto {
  @IsString() @Length(3, 3) fromCurrency!: string;
  @IsString() @Length(3, 3) toCurrency!: string;
  @IsNumber() @IsPositive() rate!: number;
  @IsDateString() date!: string;
  @IsOptional() @IsString() source?: string;
}
