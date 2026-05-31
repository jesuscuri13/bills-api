import { Controller, Post, Get, Body, UseGuards, Param, Patch, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface';
import { CreateWorkspaceRequestDto, RenameWorkspaceRequestDto, UpdateWorkspaceSettingsRequestDto } from './dto';
import { CreateWorkspaceCommand, RenameWorkspaceCommand, UpdateWorkspaceSettingsCommand, CompleteWorkspaceSetupCommand } from '@modules/workspaces/application';
import { GetWorkspaceQuery, GetUserWorkspacesQuery, GetBudgetStatusQuery } from '@modules/workspaces/application';
import { WorkspaceDto, BudgetStatusDto } from '@modules/workspaces/application';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createWorkspaceDto: CreateWorkspaceRequestDto,
  ): Promise<WorkspaceDto> {
    return this.commandBus.execute(
      new CreateWorkspaceCommand(
        user.id,
        createWorkspaceDto.name,
        createWorkspaceDto.currency || 'USD',
        createWorkspaceDto.description,
      ),
    );
  }

  @Get()
  async getMyWorkspaces(@CurrentUser() user: AuthenticatedUser): Promise<WorkspaceDto[]> {
    return this.queryBus.execute(new GetUserWorkspacesQuery(user.id));
  }

  @Get(':workspaceId')
  async getWorkspace(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WorkspaceDto> {
    return this.queryBus.execute(new GetWorkspaceQuery(workspaceId, user.id));
  }

  @Patch(':workspaceId/rename')
  async rename(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() renameDto: RenameWorkspaceRequestDto,
  ): Promise<WorkspaceDto> {
    return this.commandBus.execute(
      new RenameWorkspaceCommand(workspaceId, user.id, renameDto.name),
    );
  }

  @Patch(':workspaceId/settings')
  async updateSettings(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateWorkspaceSettingsRequestDto,
  ): Promise<WorkspaceDto> {
    return this.commandBus.execute(
      new UpdateWorkspaceSettingsCommand(workspaceId, user.id, dto.weekendMultiplier, dto.monthlyBudgetCents),
    );
  }

  @Get(':workspaceId/budget/status')
  async getBudgetStatus(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
  ): Promise<BudgetStatusDto | null> {
    return this.queryBus.execute(new GetBudgetStatusQuery(workspaceId, user.id, date));
  }

  @Post(':workspaceId/setup-complete')
  async completeSetup(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WorkspaceDto> {
    return this.commandBus.execute(
      new CompleteWorkspaceSetupCommand(workspaceId, user.id),
    );
  }
}
