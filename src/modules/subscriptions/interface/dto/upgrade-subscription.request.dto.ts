import { IsString, IsIn } from 'class-validator';

export class UpgradeSubscriptionRequestDto {
  @IsString()
  @IsIn(['FREE', 'BASIC', 'PRO'])
  planId!: string;
}
