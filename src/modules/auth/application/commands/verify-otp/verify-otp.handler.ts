import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IRefreshTokenRepository } from '@modules/auth/domain';
import { VerifyOtpCommand } from './verify-otp.command';
import type { LoginResponseDto } from '../../dto';

const REFRESH_TOKEN_TTL_DAYS = 30;

@CommandHandler(VerifyOtpCommand)
export class VerifyOtpHandler implements ICommandHandler<VerifyOtpCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IRefreshTokenRepository') private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(command: VerifyOtpCommand): Promise<LoginResponseDto> {
    const user = await this.userRepository.findByEmail(command.email);
    if (!user || !user.isActive || user.isDeleted()) throw new UnauthorizedException('Invalid code');

    if (!user.otpHash || !user.otpExpiresAt) throw new UnauthorizedException('No OTP requested');
    if (user.otpExpiresAt < new Date()) throw new UnauthorizedException('OTP expired');

    const valid = await bcrypt.compare(command.code, user.otpHash);
    if (!valid) throw new UnauthorizedException('Invalid code');

    await this.userRepository.clearOtp(user.id);

    const accessToken = this.jwtService.sign({ sub: user.id, email: user.getEmail() });
    const refreshToken = generateId() + generateId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    await this.refreshTokenRepository.create(user.id, refreshToken, expiresAt);

    return { accessToken, refreshToken, userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme };
  }
}
