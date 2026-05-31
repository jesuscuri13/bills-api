import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { IUserRepository } from '@modules/auth/domain';
import { EmailService } from '../../../infrastructure/services/email.service';
import { SendOtpCommand } from './send-otp.command';

const OTP_TTL_MINUTES = 10;

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

@CommandHandler(SendOtpCommand)
export class SendOtpHandler implements ICommandHandler<SendOtpCommand> {
  private readonly logger = new Logger(SendOtpHandler.name);

  constructor(
    @Inject('IUserRepository') private readonly userRepository: IUserRepository,
    private readonly emailService: EmailService,
  ) {}

  async execute(command: SendOtpCommand): Promise<{ message: string }> {
    const user = await this.userRepository.findByEmail(command.email);

    if (!user || !user.isActive) {
      const taken = await this.userRepository.isEmailTaken(command.email);
      if (taken) {
        // Email exists but account is deleted or inactive — can't log in
        await this.emailService.sendAccountNotAccessibleNotice(command.email).catch(() => null);
      } else {
        // Email never registered
        await this.emailService.sendRegistrationInvite(command.email).catch(() => null);
      }
      return { message: 'Código enviado a tu correo' };
    }

    const code = generateOtpCode();
    const hash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.userRepository.setOtp(user.id, hash, expiresAt);
    await this.emailService.sendOtp(user.getEmail(), code).catch((err: unknown) => {
      this.logger.error(`Failed to send OTP email to ${user.getEmail()}`, err instanceof Error ? err.stack : err);
    });

    return { message: 'Código enviado a tu correo' };
  }
}
