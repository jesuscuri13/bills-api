import {
  Controller, Get, Patch, Post, Delete,
  Body, UseGuards, UseInterceptors, UploadedFile,
  BadRequestException, HttpCode, HttpStatus, UnauthorizedException,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { GetProfileQuery } from '../application/queries/get-profile/get-profile.query';
import { UpdateProfileCommand } from '../application/commands/update-profile/update-profile.command';
import { UploadAvatarCommand } from '../application/commands/upload-avatar/upload-avatar.command';
import { DeleteAvatarCommand } from '../application/commands/delete-avatar/delete-avatar.command';
import { UpdateProfileRequestDto } from './dto/update-profile.request.dto';
import { ChangePasswordRequestDto } from './dto/change-password.request.dto';
import { ChangePasswordCommand } from '../application/commands/change-password/change-password.command';

const ALLOWED_MIMETYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  getProfile(@CurrentUser() user: AuthenticatedUser): Promise<UserDto> {
    return this.queryBus.execute(new GetProfileQuery(user.id));
  }

  @Patch()
  updateProfile(
    @Body() dto: UpdateProfileRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserDto> {
    return this.commandBus.execute(
      new UpdateProfileCommand(user.id, dto.name, dto.avatarColor),
    );
  }

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIMETYPES.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only JPEG, PNG and WebP images are allowed'), false);
        }
      },
    }),
  )
  uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserDto> {
    if (!file) throw new BadRequestException('No se proporcionó ningún archivo');
    return this.commandBus.execute(
      new UploadAvatarCommand(user.id, file.buffer, file.originalname, file.mimetype),
    );
  }

  @Delete('avatar')
  @HttpCode(HttpStatus.OK)
  deleteAvatar(@CurrentUser() user: AuthenticatedUser): Promise<UserDto> {
    return this.commandBus.execute(new DeleteAvatarCommand(user.id));
  }

  @Patch('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Body() dto: ChangePasswordRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(
      new ChangePasswordCommand(user.id, dto.currentPassword, dto.newPassword),
    );
  }
}
