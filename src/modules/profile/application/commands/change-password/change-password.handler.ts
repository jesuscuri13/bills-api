import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import { ChangePasswordCommand } from './change-password.command';

@CommandHandler(ChangePasswordCommand)
export class ChangePasswordHandler implements ICommandHandler<ChangePasswordCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(cmd: ChangePasswordCommand): Promise<void> {
    const user = await this.userRepo.findById(cmd.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const valid = await user.verifyPassword(cmd.currentPassword);
    if (!valid) throw new UnauthorizedException('La contraseña actual es incorrecta');

    await user.changePassword(cmd.newPassword);
    await this.userRepo.save(user);
  }
}
