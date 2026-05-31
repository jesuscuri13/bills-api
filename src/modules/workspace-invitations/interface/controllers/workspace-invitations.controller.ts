import {
  Controller, Post, Get, Delete, Param, Body, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { InviteMemberCommand } from '../../application/commands/invite-member/invite-member.command';
import { CancelInvitationCommand } from '../../application/commands/cancel-invitation/cancel-invitation.command';
import { ListInvitationsQuery } from '../../application/queries/list-invitations/list-invitations.query';
import type { InvitationDto } from '../../application/dto';
import type { WorkspaceRole } from '../../domain';

class InviteMemberDto {
  email!: string;
  role?: WorkspaceRole;
}

@Controller('workspaces/:workspaceId/invitations')
@UseGuards(JwtAuthGuard)
export class WorkspaceInvitationsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  invite(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: InviteMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InvitationDto> {
    return this.commandBus.execute(
      new InviteMemberCommand(workspaceId, user.id, dto.email, dto.role ?? 'MEMBER'),
    );
  }

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InvitationDto[]> {
    return this.queryBus.execute(new ListInvitationsQuery(workspaceId, user.id));
  }

  @Delete(':invitationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param('workspaceId') workspaceId: string,
    @Param('invitationId') invitationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(
      new CancelInvitationCommand(workspaceId, user.id, invitationId),
    );
  }
}
