import { IsInt, IsNotEmpty, IsDateString, IsOptional, IsString, NotEquals } from 'class-validator';

export class CreateGoalEntryRequestDto {
  @IsInt() @NotEquals(0)
  amountCents!: number;

  @IsDateString()
  date!: string;

  @IsOptional() @IsString() @IsNotEmpty()
  note?: string;

  @IsOptional() @IsString()
  sourceAccountId?: string;
}
