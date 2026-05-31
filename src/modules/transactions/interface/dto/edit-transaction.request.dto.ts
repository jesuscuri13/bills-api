import { IsDateString, IsString, IsInt, IsPositive, IsOptional } from 'class-validator';

export class EditTransactionRequestDto {
  @IsDateString()
  date!: string;

  @IsString()
  description!: string;

  @IsString()
  type!: string;

  @IsInt()
  @IsPositive()
  amountCents!: number;

  @IsString()
  accountId!: string;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsOptional()
  @IsString()
  toAccountId?: string;
}
