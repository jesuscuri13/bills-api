import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import { UserPresenter } from '@modules/auth/interface/presenters/user.presenter';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { UpdateThemeCommand } from './update-theme.command';

@CommandHandler(UpdateThemeCommand)
export class UpdateThemeHandler implements ICommandHandler<UpdateThemeCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(cmd: UpdateThemeCommand): Promise<UserDto> {
    const user = await this.userRepo.findById(cmd.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    user.updateTheme(cmd.theme);

    const saved = await this.userRepo.save(user);
    return UserPresenter.toDto(saved);
  }
}
