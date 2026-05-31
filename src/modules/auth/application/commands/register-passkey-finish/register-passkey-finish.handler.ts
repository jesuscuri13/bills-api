import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyRegistrationResponse } from '@simplewebauthn/server';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IPasskeyRepository, IWebAuthnChallengeRepository } from '@modules/auth/domain';
import { RegisterPasskeyFinishCommand } from './register-passkey-finish.command';

@CommandHandler(RegisterPasskeyFinishCommand)
export class RegisterPasskeyFinishHandler implements ICommandHandler<RegisterPasskeyFinishCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
    @Inject('IWebAuthnChallengeRepository') private readonly challengeRepository: IWebAuthnChallengeRepository,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: RegisterPasskeyFinishCommand): Promise<{ id: string; name: string | null; createdAt: Date }> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const rpId = this.configService.getOrThrow<string>('WEBAUTHN_RP_ID');
    const origin = rpId === 'localhost' ? 'http://localhost:4200' : `https://${rpId}`;

    const response = command.response as RegistrationResponseJSON;
    const challengeRecord = await this.challengeRepository.findAndDelete(response.response.clientDataJSON
      ? JSON.parse(Buffer.from(response.response.clientDataJSON, 'base64url').toString()).challenge
      : '');

    if (!challengeRecord || challengeRecord.type !== 'registration') {
      throw new BadRequestException('Invalid or expired challenge');
    }

    // Re-fetch challenge from response to verify properly
    const clientData = JSON.parse(Buffer.from(response.response.clientDataJSON, 'base64url').toString());
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: clientData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpId,
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new BadRequestException('Passkey registration failed');
    }

    const { credential } = verification.registrationInfo;

    const saved = await this.passkeyRepository.save({
      id: generateId(),
      userId: command.userId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: BigInt(credential.counter),
      deviceType: verification.registrationInfo.credentialDeviceType,
      backedUp: verification.registrationInfo.credentialBackedUp,
      transports: response.response.transports ? JSON.stringify(response.response.transports) : null,
      name: command.name ?? null,
    });

    return { id: saved.id, name: saved.name, createdAt: saved.createdAt };
  }
}
