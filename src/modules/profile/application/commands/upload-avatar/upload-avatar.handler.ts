import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, NotFoundException } from '@nestjs/common';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import type { IStorageService } from '@common/storage/storage.service.interface';
import { UserPresenter } from '@modules/auth/interface/presenters/user.presenter';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { UploadAvatarCommand } from './upload-avatar.command';

@CommandHandler(UploadAvatarCommand)
export class UploadAvatarHandler implements ICommandHandler<UploadAvatarCommand> {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
    @Inject('IStorageService')
    private readonly storageService: IStorageService,
  ) {}

  async execute(cmd: UploadAvatarCommand): Promise<UserDto> {
    const user = await this.userRepo.findById(cmd.userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (user.avatarUrl) {
      await this.storageService.delete(user.avatarUrl);
    }

    user.avatarUrl = await this.storageService.upload(cmd.buffer, cmd.filename, cmd.mimetype);
    user.updatedAt = new Date();

    const saved = await this.userRepo.save(user);
    return UserPresenter.toDto(saved);
  }
}
