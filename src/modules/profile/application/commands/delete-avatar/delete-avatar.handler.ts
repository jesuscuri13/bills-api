import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import type { IStorageService } from '@common/storage/storage.service.interface';
import { UserPresenter } from '@modules/auth/interface/presenters/user.presenter';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { DeleteAvatarCommand } from './delete-avatar.command';

@CommandHandler(DeleteAvatarCommand)
export class DeleteAvatarHandler implements ICommandHandler<DeleteAvatarCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
    @Inject('IStorageService')
    private readonly storageService: IStorageService,
  ) {}

  async execute(cmd: DeleteAvatarCommand): Promise<UserDto> {
    const user = await this.userRepo.findById(cmd.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (user.avatarUrl) {
      await this.storageService.delete(user.avatarUrl);
      user.avatarUrl = null;
      user.updatedAt = new Date();
      await this.userRepo.save(user);
    }

    return UserPresenter.toDto(user);
  }
}
