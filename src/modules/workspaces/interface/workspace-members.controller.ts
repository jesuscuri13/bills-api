import {
  Controller, Get, Patch, Delete, Param, Body,
  UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { IsString, IsIn } from 'class-validator';
import { JwtAuthGuard } from '@modules/auth/interface';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface';
import { WorkspaceRoleEnum } from '@modules/workspaces/domain';
import { ListMembersQuery } from '../application/queries/list-members/list-members.query';
import { ChangeMemberRoleCommand } from '../application/commands/change-member-role/change-member-role.command';
import { RemoveMemberCommand } from '../application/commands/remove-member/remove-member.command';
import type { WorkspaceMemberDto } from '../application/dto/workspace-member.dto';

class ChangeRoleDto {
  @IsString()
  @IsIn(Object.values(WorkspaceRoleEnum))
  role!: string;
}

@Controller('workspaces/:workspaceId/members')
@UseGuards(JwtAuthGuard)
export class WorkspaceMembersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WorkspaceMemberDto[]> {
    return this.queryBus.execute(new ListMembersQuery(workspaceId, user.id));
  }

  @Patch(':memberId/role')
  changeRole(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @Body() dto: ChangeRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WorkspaceMemberDto> {
    return this.commandBus.execute(
      new ChangeMemberRoleCommand(workspaceId, user.id, memberId, dto.role),
    );
  }

  @Delete(':memberId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(
      new RemoveMemberCommand(workspaceId, user.id, memberId),
    );
  }
}
