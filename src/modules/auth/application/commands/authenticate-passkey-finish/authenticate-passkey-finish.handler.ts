import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { generateId } from '@common/utils/id-generator';
import type { IUserRepository, IPasskeyRepository, IWebAuthnChallengeRepository, IRefreshTokenRepository } from '@modules/auth/domain';
import { AuthenticatePasskeyFinishCommand } from './authenticate-passkey-finish.command';
import type { LoginResponseDto } from '../../dto';

const REFRESH_TOKEN_TTL_DAYS = 30;

@CommandHandler(AuthenticatePasskeyFinishCommand)
export class AuthenticatePasskeyFinishHandler implements ICommandHandler<AuthenticatePasskeyFinishCommand> {
  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    @Inject('IPasskeyRepository') private readonly passkeyRepository: IPasskeyRepository,
    @Inject('IWebAuthnChallengeRepository') private readonly challengeRepository: IWebAuthnChallengeRepository,
    @Inject('IRefreshTokenRepository') private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: AuthenticatePasskeyFinishCommand): Promise<LoginResponseDto> {
    const rpId = this.configService.getOrThrow<string>('WEBAUTHN_RP_ID');
    const origin = rpId === 'localhost' ? 'http://localhost:4200' : `https://${rpId}`;

    const response = command.response as AuthenticationResponseJSON;
    const clientData = JSON.parse(Buffer.from(response.response.clientDataJSON, 'base64url').toString());
    const challengeRecord = await this.challengeRepository.findAndDelete(clientData.challenge);

    if (!challengeRecord || challengeRecord.type !== 'authentication') {
      throw new BadRequestException('Invalid or expired challenge');
    }

    const passkey = await this.passkeyRepository.findByCredentialId(response.id);
    if (!passkey) throw new UnauthorizedException('Passkey no encontrada');

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: clientData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpId,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: passkey.transports ? JSON.parse(passkey.transports) : [],
      },
    });

    if (!verification.verified) throw new UnauthorizedException('Passkey authentication failed');

    await this.passkeyRepository.updateCounter(passkey.id, BigInt(verification.authenticationInfo.newCounter), new Date());

    const user = await this.userRepository.findById(passkey.userId);
    if (!user || !user.isActive || user.isDeleted()) throw new UnauthorizedException('User not found or inactive');

    const accessToken = this.jwtService.sign({ sub: user.id, email: user.getEmail() });
    const refreshToken = generateId() + generateId();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    await this.refreshTokenRepository.create(user.id, refreshToken, expiresAt);

    return { accessToken, refreshToken, userId: user.id, email: user.getEmail(), name: user.name, theme: user.theme };
  }
}
