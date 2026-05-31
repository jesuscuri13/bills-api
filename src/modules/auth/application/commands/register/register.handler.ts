import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { IUserRepository } from '@modules/auth/domain';
import { User, UserRegisteredDomainEvent } from '@modules/auth/domain';
import { generateId } from '@common/utils/id-generator';
import { UserDto } from '@modules/auth/application';
import { UserPresenter } from '@modules/auth/interface';
import { EmailService } from '@modules/auth/infrastructure/services/email.service';
import { RegisterCommand } from './register.command';

const OTP_TTL_MINUTES = 10;

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

@CommandHandler(RegisterCommand)
export class RegisterHandler implements ICommandHandler<RegisterCommand> {
  private readonly logger = new Logger(RegisterHandler.name);

  constructor(
    @Inject('IUserRepository') private userRepository: IUserRepository,
    private eventBus: EventBus,
    private emailService: EmailService,
  ) {}

  async execute(command: RegisterCommand): Promise<UserDto> {
    const existingUser = await this.userRepository.findByEmail(command.email);

    if (existingUser) {
      if (!existingUser.isActive) {
        // Suspended account — contact support
        await this.emailService.sendAccountNotAccessibleNotice(command.email).catch(() => null);
      } else {
        // Active account (verified or not) — send a fresh OTP so they can log in
        await this.sendOtp(existingUser.id, existingUser.getEmail());
      }
      return { id: generateId(), email: command.email, name: command.name, avatarUrl: null, avatarColor: null, isActive: true, theme: 'DARK', createdAt: new Date() };
    }

    // Soft-deleted user — free the email and allow fresh registration
    const deletedUser = await this.userRepository.findDeletedByEmail(command.email);
    if (deletedUser) {
      await this.userRepository.prepareEmailForReuse(deletedUser);
    }

    const userId = generateId();
    const user = await User.create(userId, command.email, command.name, command.password);
    const savedUser = await this.userRepository.save(user);

    this.eventBus.publish(
      new UserRegisteredDomainEvent(savedUser.id, savedUser.getEmail(), savedUser.name),
    );

    await this.sendOtp(savedUser.id, savedUser.getEmail());

    return UserPresenter.toDto(savedUser);
  }

  private async sendOtp(userId: string, email: string): Promise<void> {
    const code = generateOtpCode();
    const hash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
    await this.userRepository.setOtp(userId, hash, expiresAt);
    await this.emailService.sendOtp(email, code).catch((err: unknown) => {
      this.logger.error(`Failed to send OTP email to ${email}`, err instanceof Error ? err.stack : err);
    });
  }
}
