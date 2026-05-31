import { IsString, IsNotEmpty, Length } from 'class-validator';

export class SetupTotpRequestDto {}

export class EnableTotpRequestDto {
  @IsString()
  @Length(6, 6)
  code!: string;
}

export class DisableTotpRequestDto {
  @IsString()
  @Length(6, 6)
  code!: string;
}

export class VerifyTotpRequestDto {
  @IsString()
  @IsNotEmpty()
  tempToken!: string;

  @IsString()
  @Length(6, 6)
  code!: string;
}
