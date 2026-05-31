import { Controller, Post, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { AcceptInvitationCommand } from '../../application/commands/accept-invitation/accept-invitation.command';
import { DeclineInvitationCommand } from '../../application/commands/decline-invitation/decline-invitation.command';
import type { InvitationDto } from '../../application/dto';

@Controller('invitations')
@UseGuards(JwtAuthGuard)
export class InvitationTokenController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':token/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @Param('token') token: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InvitationDto> {
    return this.commandBus.execute(
      new AcceptInvitationCommand(token, user.id, user.email),
    );
  }

  @Post(':token/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @Param('token') token: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InvitationDto> {
    return this.commandBus.execute(
      new DeclineInvitationCommand(token, user.id, user.email),
    );
  }
}
