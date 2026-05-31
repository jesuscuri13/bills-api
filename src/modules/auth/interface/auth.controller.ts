import {
  Controller,
  Post,
  Body,
  Get,
  Delete,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Request } from 'express';
import { RegisterRequestDto, LoginRequestDto } from './dto';
import {
  RegisterCommand,
  LoginCommand,
  RefreshTokenCommand,
  LogoutCommand,
  SendOtpCommand,
  VerifyOtpCommand,
  SetupTotpCommand,
  EnableTotpCommand,
  DisableTotpCommand,
  VerifyTotpCommand,
  RegisterPasskeyStartCommand,
  RegisterPasskeyFinishCommand,
  AuthenticatePasskeyStartCommand,
  AuthenticatePasskeyFinishCommand,
  RemovePasskeyCommand,
} from '../application/commands';
import { GetCurrentUserQuery, ListPasskeysQuery } from '../application/queries';
import { UserDto, LoginResponseDto } from '../application/dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from './decorators/current-user.decorator';
import {
  RefreshTokenRequestDto,
  LogoutRequestDto,
  SendOtpRequestDto,
  VerifyOtpRequestDto,
  SetupTotpRequestDto,
  EnableTotpRequestDto,
  DisableTotpRequestDto,
  VerifyTotpRequestDto,
  RegisterPasskeyFinishRequestDto,
  AuthenticatePasskeyStartRequestDto,
  AuthenticatePasskeyFinishRequestDto,
  UpdatePasskeyRequestDto,
} from './dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  // ── Password auth ──────────────────────────────────────────────────────────

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterRequestDto): Promise<UserDto> {
    return this.commandBus.execute(new RegisterCommand(dto.email, dto.name, dto.password));
  }

  @Post('login')
  @HttpCode(HttpStatus.CREATED)
  login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    return this.commandBus.execute(new LoginCommand(dto.email, dto.password));
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getCurrentUser(@CurrentUser() user: AuthenticatedUser): Promise<UserDto> {
    return this.queryBus.execute(new GetCurrentUserQuery(user.id));
  }

  // ── Session management ────────────────────────────────────────────────────

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenRequestDto): Promise<LoginResponseDto> {
    return this.commandBus.execute(new RefreshTokenCommand(dto.refreshToken));
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() dto: LogoutRequestDto): Promise<void> {
    return this.commandBus.execute(new LogoutCommand(dto.refreshToken));
  }

  // ── OTP (email passwordless) ──────────────────────────────────────────────

  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  sendOtp(@Body() dto: SendOtpRequestDto): Promise<{ message: string }> {
    return this.commandBus.execute(new SendOtpCommand(dto.email));
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.CREATED)
  verifyOtp(@Body() dto: VerifyOtpRequestDto): Promise<LoginResponseDto> {
    return this.commandBus.execute(new VerifyOtpCommand(dto.email, dto.code));
  }

  // ── 2FA / TOTP ────────────────────────────────────────────────────────────

  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  setupTotp(@CurrentUser() user: AuthenticatedUser, @Body() _dto: SetupTotpRequestDto): Promise<{ otpAuthUri: string }> {
    return this.commandBus.execute(new SetupTotpCommand(user.id));
  }

  @Post('2fa/enable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  enableTotp(@CurrentUser() user: AuthenticatedUser, @Body() dto: EnableTotpRequestDto): Promise<void> {
    return this.commandBus.execute(new EnableTotpCommand(user.id, dto.code));
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  disableTotp(@CurrentUser() user: AuthenticatedUser, @Body() dto: DisableTotpRequestDto): Promise<void> {
    return this.commandBus.execute(new DisableTotpCommand(user.id, dto.code));
  }

  @Post('2fa/verify')
  @HttpCode(HttpStatus.CREATED)
  verifyTotp(@Body() dto: VerifyTotpRequestDto): Promise<LoginResponseDto> {
    return this.commandBus.execute(new VerifyTotpCommand(dto.tempToken, dto.code));
  }

  // ── Passkeys / WebAuthn ───────────────────────────────────────────────────

  @Post('passkeys/register/start')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  registerPasskeyStart(@CurrentUser() user: AuthenticatedUser): Promise<unknown> {
    return this.commandBus.execute(new RegisterPasskeyStartCommand(user.id));
  }

  @Post('passkeys/register/finish')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  registerPasskeyFinish(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterPasskeyFinishRequestDto,
  ): Promise<{ id: string; name: string | null; createdAt: Date }> {
    return this.commandBus.execute(new RegisterPasskeyFinishCommand(user.id, dto.response, dto.name));
  }

  @Post('passkeys/authenticate/start')
  @HttpCode(HttpStatus.OK)
  authenticatePasskeyStart(@Body() dto: AuthenticatePasskeyStartRequestDto): Promise<unknown> {
    return this.commandBus.execute(new AuthenticatePasskeyStartCommand(dto.email));
  }

  @Post('passkeys/authenticate/finish')
  @HttpCode(HttpStatus.CREATED)
  authenticatePasskeyFinish(@Body() dto: AuthenticatePasskeyFinishRequestDto): Promise<LoginResponseDto> {
    return this.commandBus.execute(new AuthenticatePasskeyFinishCommand(dto.response));
  }

  @Get('passkeys')
  @UseGuards(JwtAuthGuard)
  listPasskeys(@CurrentUser() user: AuthenticatedUser): Promise<unknown[]> {
    return this.queryBus.execute(new ListPasskeysQuery(user.id));
  }

  @Delete('passkeys/:passkeyId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  removePasskey(
    @CurrentUser() user: AuthenticatedUser,
    @Param('passkeyId') passkeyId: string,
  ): Promise<void> {
    return this.commandBus.execute(new RemovePasskeyCommand(user.id, passkeyId));
  }
}
