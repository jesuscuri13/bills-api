import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateSecret, generateURI } from 'otplib';
import type { IUserRepository } from '@modules/auth/domain';
import { SetupTotpCommand } from './setup-totp.command';

@CommandHandler(SetupTotpCommand)
export class SetupTotpHandler implements ICommandHandler<SetupTotpCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: SetupTotpCommand): Promise<{ otpAuthUri: string }> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const secret = generateSecret();
    await this.userRepository.setTotpSecret(command.userId, secret);

    const appName = this.configService.get<string>('WEBAUTHN_RP_NAME') ?? 'Aura Finance';
    const otpAuthUri = generateURI({ label: user.getEmail(), secret, issuer: appName });

    return { otpAuthUri };
  }
}
