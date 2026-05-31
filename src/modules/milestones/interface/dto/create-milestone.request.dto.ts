import { IsString, IsInt, IsPositive, IsDateString, IsOptional } from 'class-validator';

export class CreateMilestoneRequestDto {
  @IsString()
  description!: string;

  @IsInt()
  @IsPositive()
  amountCents!: number;

  @IsDateString()
  targetDate!: string;

  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;
}
