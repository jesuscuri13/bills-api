import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
import type { IUserRepository, IPasskeyRepository, IWebAuthnChallengeRepository } from '@modules/auth/domain';
import { AuthenticatePasskeyStartCommand } from './authenticate-passkey-start.command';

const CHALLENGE_TTL_SECONDS = 60;

@CommandHandler(AuthenticatePasskeyStartCommand)
export class AuthenticatePasskeyStartHandler implements ICommandHandler<AuthenticatePasskeyStartCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
    @Inject('IWebAuthnChallengeRepository') private readonly challengeRepository: IWebAuthnChallengeRepository,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: AuthenticatePasskeyStartCommand): Promise<unknown> {
    const rpId = this.configService.getOrThrow<string>('WEBAUTHN_RP_ID');

    let allowCredentials: { id: string; transports?: any[] }[] | undefined;
    let userId: string | null = null;

    if (command.email) {
      const user = await this.userRepository.findByEmail(command.email);
      if (user) {
        userId = user.id;
        const passkeys = await this.passkeyRepository.findByUserId(user.id);
        allowCredentials = passkeys.map((pk) => ({
          id: pk.credentialId,
          transports: pk.transports ? JSON.parse(pk.transports) : [],
        }));
      }
    }

    const options = await generateAuthenticationOptions({
      rpID: rpId,
      userVerification: 'preferred',
      allowCredentials,
    });

    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000);
    await this.challengeRepository.save(userId, options.challenge, 'authentication', expiresAt);

    return options;
  }
}
