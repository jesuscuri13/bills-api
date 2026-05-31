import { Controller, Patch, Body, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import type { UserDto } from '@modules/auth/application/dto/user.dto';
import { GetProfileQuery } from '../application/queries/get-profile/get-profile.query';
import { UpdateThemeCommand } from '../application/commands/update-theme/update-theme.command';
import { UpdateThemeRequestDto } from './dto/update-theme.request.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Patch('me')
  updateMe(
    @Body() dto: UpdateThemeRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserDto> {
    if (dto.theme !== undefined) {
      return this.commandBus.execute(new UpdateThemeCommand(user.id, dto.theme));
    }
    return this.queryBus.execute(new GetProfileQuery(user.id));
  }
}
