import { IsNumber, IsBoolean, IsOptional, IsString, Min } from 'class-validator';

export class UpdatePlanDto {
  @IsOptional() @IsNumber() @Min(0) monthlyPriceCents?: number;
  @IsOptional() @IsNumber() @Min(0) yearlyPriceCents?: number;
  @IsOptional() @IsNumber() @Min(1) maxWorkspaces?: number;
  @IsOptional() @IsNumber() @Min(1) maxMembersPerWorkspace?: number;
  @IsOptional() @IsNumber() @Min(1) maxAccountsPerWorkspace?: number;
  @IsOptional() @IsBoolean() canInviteMembers?: boolean;
  @IsOptional() @IsBoolean() canExportData?: boolean;
  @IsOptional() @IsBoolean() canUseRecurring?: boolean;
  @IsOptional() @IsBoolean() canViewReports?: boolean;
  @IsOptional() @IsBoolean() canManageContacts?: boolean;
  @IsOptional() @IsString() displayName?: string;
}
