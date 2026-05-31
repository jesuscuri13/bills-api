import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateRegistrationOptions } from '@simplewebauthn/server';
import type { IUserRepository, IPasskeyRepository, IWebAuthnChallengeRepository } from '@modules/auth/domain';
import { RegisterPasskeyStartCommand } from './register-passkey-start.command';

const CHALLENGE_TTL_SECONDS = 60;

@CommandHandler(RegisterPasskeyStartCommand)
export class RegisterPasskeyStartHandler implements ICommandHandler<RegisterPasskeyStartCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
    @Inject('IWebAuthnChallengeRepository') private readonly challengeRepository: IWebAuthnChallengeRepository,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: RegisterPasskeyStartCommand): Promise<unknown> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const existingPasskeys = await this.passkeyRepository.findByUserId(command.userId);
    const rpId = this.configService.getOrThrow<string>('WEBAUTHN_RP_ID');
    const rpName = this.configService.getOrThrow<string>('WEBAUTHN_RP_NAME');

    const options = await generateRegistrationOptions({
      rpName,
      rpID: rpId,
      userName: user.getEmail(),
      userDisplayName: user.name,
      attestationType: 'none',
      excludeCredentials: existingPasskeys.map((pk) => ({
        id: pk.credentialId,
        transports: pk.transports ? JSON.parse(pk.transports) : [],
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000);
    await this.challengeRepository.save(command.userId, options.challenge, 'registration', expiresAt);

    return options;
  }
}
