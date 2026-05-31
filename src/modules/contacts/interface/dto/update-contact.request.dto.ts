import { IsString, IsInt, IsOptional } from 'class-validator';

export class UpdateContactRequestDto {
  @IsString()
  name!: string;

  @IsOptional()
  notes?: string | null;

  @IsOptional()
  @IsInt()
  openingDebtCents?: number | null;
}
