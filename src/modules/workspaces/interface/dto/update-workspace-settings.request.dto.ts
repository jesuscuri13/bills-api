import { IsNumber, IsInt, IsOptional, Min, Max } from 'class-validator';

export class UpdateWorkspaceSettingsRequestDto {
  @IsOptional()
  @IsNumber() @Min(1.0) @Max(3.0)
  weekendMultiplier?: number;

  @IsOptional()
  @IsInt() @Min(0)
  monthlyBudgetCents?: number | null;
}
