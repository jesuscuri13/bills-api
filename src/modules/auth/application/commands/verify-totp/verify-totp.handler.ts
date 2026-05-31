import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verifySync } from 'otplib';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IRefreshTokenRepository } from '@modules/auth/domain';
import { VerifyTotpCommand } from './verify-totp.command';
import type { LoginResponseDto } from '../../dto';

const REFRESH_TOKEN_TTL_DAYS = 30;

@CommandHandler(VerifyTotpCommand)
export class VerifyTotpHandler implements ICommandHandler<VerifyTotpCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IRefreshTokenRepository') private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(command: VerifyTotpCommand): Promise<LoginResponseDto> {
    let payload: any;
    try {
      payload = this.jwtService.verify(command.tempToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired temp token');
    }

    if (!payload.requires2fa) throw new UnauthorizedException('Token is not a 2FA temp token');

    const user = await this.userRepository.findById(payload.sub);
    if (!user || !user.isActive || user.isDeleted()) throw new UnauthorizedException('Usuario no encontrado');
    if (!user.isTotpEnabled || !user.totpSecret) throw new UnauthorizedException('2FA not configured');

    const { valid } = verifySync({ token: command.code, secret: user.totpSecret });
    if (!valid) throw new UnauthorizedException('Invalid TOTP code');

    const accessToken = this.jwtService.sign({ sub: user.id, email: user.getEmail() });
    const refreshToken = generateId() + generateId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    await this.refreshTokenRepository.create(user.id, refreshToken, expiresAt);

    return { accessToken, refreshToken, userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme };
  }
}
