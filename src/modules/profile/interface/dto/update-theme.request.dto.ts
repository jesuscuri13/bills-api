import { IsIn, IsOptional } from 'class-validator';

export class UpdateThemeRequestDto {
  @IsOptional()
  @IsIn(['DARK', 'LIGHT'])
  theme?: string;
}
