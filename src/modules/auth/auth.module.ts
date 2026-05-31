import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';

import {
  RegisterHandler, LoginHandler,
  RefreshTokenHandler, LogoutHandler,
  SendOtpHandler, VerifyOtpHandler,
  SetupTotpHandler, EnableTotpHandler, DisableTotpHandler, VerifyTotpHandler,
  RegisterPasskeyStartHandler, RegisterPasskeyFinishHandler,
  AuthenticatePasskeyStartHandler, AuthenticatePasskeyFinishHandler,
  RemovePasskeyHandler,
} from './application/commands';
import { GetCurrentUserHandler, ListPasskeysHandler } from './application/queries';
import { AuthController } from './interface/auth.controller';
import { UserRepository } from './infrastructure/repositories/user.repository';
import { RefreshTokenRepository } from './infrastructure/repositories/refresh-token.repository';
import { PasskeyRepository, WebAuthnChallengeRepository } from './infrastructure/repositories/passkey.repository';
import { EmailService } from './infrastructure/services/email.service';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';
import { UserRegisteredEventHandler } from './infrastructure/event-handlers/user-registered.handler';
import { AuthExceptionFilter } from './interface/filters/auth-exception.filter';
import { AdminGuard } from './interface/guards/admin.guard';

const commandHandlers = [
  RegisterHandler, LoginHandler,
  RefreshTokenHandler, LogoutHandler,
  SendOtpHandler, VerifyOtpHandler,
  SetupTotpHandler, EnableTotpHandler, DisableTotpHandler, VerifyTotpHandler,
  RegisterPasskeyStartHandler, RegisterPasskeyFinishHandler,
  AuthenticatePasskeyStartHandler, AuthenticatePasskeyFinishHandler,
  RemovePasskeyHandler,
];

const queryHandlers = [GetCurrentUserHandler, ListPasskeysHandler];

@Module({
  imports: [
    CqrsModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'your-secret-key',
        signOptions: { expiresIn: '24h' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    { provide: 'IUserRepository', useClass: UserRepository },
    { provide: 'IRefreshTokenRepository', useClass: RefreshTokenRepository },
    { provide: 'IPasskeyRepository', useClass: PasskeyRepository },
    { provide: 'IWebAuthnChallengeRepository', useClass: WebAuthnChallengeRepository },
    JwtStrategy,
    EmailService,
    UserRegisteredEventHandler,
    { provide: APP_FILTER, useClass: AuthExceptionFilter },
    AdminGuard,
  ],
  exports: ['IUserRepository', AdminGuard],
})
export class AuthModule {}
