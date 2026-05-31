import { IsString, IsNotEmpty } from 'class-validator';

export class LogoutRequestDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
