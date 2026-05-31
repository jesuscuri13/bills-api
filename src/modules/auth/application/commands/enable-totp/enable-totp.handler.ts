import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { verifySync } from 'otplib';
import type { IUserRepository } from '@modules/auth/domain';
import { EnableTotpCommand } from './enable-totp.command';

@CommandHandler(EnableTotpCommand)
export class EnableTotpHandler implements ICommandHandler<EnableTotpCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
  ) {}

  async execute(command: EnableTotpCommand): Promise<void> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (!user.totpSecret) throw new BadRequestException('TOTP setup not initiated. Call POST /auth/2fa/setup first');
    if (user.isTotpEnabled) throw new BadRequestException('TOTP already enabled');

    const { valid } = verifySync({ token: command.code, secret: user.totpSecret });
    if (!valid) throw new UnauthorizedException('Invalid TOTP code');

    await this.userRepository.enableTotp(command.userId);
  }
}
