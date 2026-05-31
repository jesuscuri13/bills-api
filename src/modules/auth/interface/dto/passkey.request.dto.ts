import { IsEmail, IsOptional, IsString, IsObject } from 'class-validator';

export class RegisterPasskeyFinishRequestDto {
  @IsObject()
  response!: unknown;

  @IsOptional()
  @IsString()
  name?: string;
}

export class AuthenticatePasskeyStartRequestDto {
  @IsOptional()
  @IsEmail()
  email?: string;
}

export class AuthenticatePasskeyFinishRequestDto {
  @IsObject()
  response!: unknown;
}

export class UpdatePasskeyRequestDto {
  @IsOptional()
  @IsString()
  name?: string;
}
