import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IRefreshTokenRepository } from '@modules/auth/domain';
import { RefreshTokenCommand } from './refresh-token.command';
import type { LoginResponseDto } from '../../dto';

const REFRESH_TOKEN_TTL_DAYS = 30;

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler implements ICommandHandler<RefreshTokenCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IRefreshTokenRepository') private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(command: RefreshTokenCommand): Promise<LoginResponseDto> {
    const record = await this.refreshTokenRepository.findByToken(command.refreshToken);
    if (!record) throw new UnauthorizedException('Invalid refresh token');
    if (record.expiresAt < new Date()) {
      await this.refreshTokenRepository.deleteByToken(command.refreshToken);
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = await this.userRepository.findById(record.userId);
    if (!user || !user.isActive || user.isDeleted()) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Rotate: delete old, issue new
    await this.refreshTokenRepository.deleteByToken(command.refreshToken);
    const newRefreshToken = generateId() + generateId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    await this.refreshTokenRepository.create(user.id, newRefreshToken, expiresAt);

    const accessToken = this.jwtService.sign({ sub: user.id, email: user.getEmail() });

    return { accessToken, refreshToken: newRefreshToken, userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme };
  }
}
