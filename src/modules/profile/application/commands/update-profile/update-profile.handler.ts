import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import { UserPresenter } from '@modules/auth/interface/presenters/user.presenter';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { UpdateProfileCommand } from './update-profile.command';

@CommandHandler(UpdateProfileCommand)
export class UpdateProfileHandler implements ICommandHandler<UpdateProfileCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(cmd: UpdateProfileCommand): Promise<UserDto> {
    const user = await this.userRepo.findById(cmd.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    user.updateProfile({
      name: cmd.name,
      ...(cmd.avatarColor !== undefined && { avatarColor: cmd.avatarColor }),
    });

    const saved = await this.userRepo.save(user);
    return UserPresenter.toDto(saved);
  }
}
