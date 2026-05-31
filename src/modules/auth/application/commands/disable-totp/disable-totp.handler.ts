import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { verifySync } from 'otplib';
import type { IUserRepository } from '@modules/auth/domain';
import { DisableTotpCommand } from './disable-totp.command';

@CommandHandler(DisableTotpCommand)
export class DisableTotpHandler implements ICommandHandler<DisableTotpCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
  ) {}

  async execute(command: DisableTotpCommand): Promise<void> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (!user.isTotpEnabled || !user.totpSecret) throw new BadRequestException('TOTP is not enabled');

    const { valid } = verifySync({ token: command.code, secret: user.totpSecret });
    if (!valid) throw new UnauthorizedException('Invalid TOTP code');

    await this.userRepository.disableTotp(command.userId);
  }
}
