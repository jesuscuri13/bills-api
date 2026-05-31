import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IRefreshTokenRepository } from '@modules/auth/domain';
import { InvalidCredentialsException, UserLoggedInDomainEvent } from '@modules/auth/domain';
import { LoginCommand } from './login.command';
import { LoginResponseDto } from '@modules/auth/application';

const REFRESH_TOKEN_TTL_DAYS = 30;

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    @Inject('IUserRepository') private userRepository: IUserRepository,
    @Inject('IRefreshTokenRepository') private refreshTokenRepository: IRefreshTokenRepository,
    private jwtService: JwtService,
    private eventBus: EventBus,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResponseDto> {
    const user = await this.userRepository.findByEmail(command.email);
    if (!user) throw new InvalidCredentialsException();

    const isPasswordValid = await user.verifyPassword(command.password);
    if (!isPasswordValid) throw new InvalidCredentialsException();

    if (!user.isActive || user.isDeleted()) throw new InvalidCredentialsException();

    // If TOTP is enabled, issue a short-lived temp token — no refresh token yet.
    // The full session is created after TOTP verification via POST /auth/2fa/verify.
    if (user.isTotpEnabled) {
      const tempToken = this.jwtService.sign(
        { sub: user.id, email: user.getEmail(), requires2fa: true },
        { expiresIn: '5m' },
      );
      return { accessToken: tempToken, refreshToken: '', userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme, requiresTwoFactor: true };
    }

    const accessToken = this.jwtService.sign({ sub: user.id, email: user.getEmail() });

    const refreshToken = generateId() + generateId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    await this.refreshTokenRepository.create(user.id, refreshToken, expiresAt);

    this.eventBus.publish(new UserLoggedInDomainEvent(user.id, user.getEmail()));

    return { accessToken, refreshToken, userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme };
  }
}
