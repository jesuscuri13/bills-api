import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/auth/auth.module';
import { GetProfileHandler } from './application/queries/get-profile/get-profile.handler';
import { UpdateProfileHandler } from './application/commands/update-profile/update-profile.handler';
import { UploadAvatarHandler } from './application/commands/upload-avatar/upload-avatar.handler';
import { DeleteAvatarHandler } from './application/commands/delete-avatar/delete-avatar.handler';
import { ChangePasswordHandler } from './application/commands/change-password/change-password.handler';
import { UpdateThemeHandler } from './application/commands/update-theme/update-theme.handler';
import { ProfileController } from './interface/profile.controller';
import { UsersController } from './interface/users.controller';

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [ProfileController, UsersController],
  providers: [
    GetProfileHandler,
    UpdateProfileHandler,
    UploadAvatarHandler,
    DeleteAvatarHandler,
    ChangePasswordHandler,
    UpdateThemeHandler,
  ],
})
export class ProfileModule {}
