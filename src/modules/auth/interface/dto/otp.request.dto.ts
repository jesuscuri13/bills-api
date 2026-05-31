import { IsEmail, IsString, Length } from 'class-validator';

export class SendOtpRequestDto {
  @IsEmail()
  email!: string;
}

export class VerifyOtpRequestDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(6, 6)
  code!: string;
}
