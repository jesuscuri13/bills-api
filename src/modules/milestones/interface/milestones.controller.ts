import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateMilestoneCommand, UpdateMilestoneCommand, DeleteMilestoneCommand,
  GetMilestonesQuery, GetSafeToSpendQuery,
  MilestoneDto, SafeToSpendDto,
} from '../application';
import { CreateMilestoneRequestDto, UpdateMilestoneRequestDto } from './dto';

function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr.substring(0, 10) + 'T00:00:00.000Z');
}

@Controller('workspaces/:workspaceId/milestones')
@UseGuards(JwtAuthGuard)
export class MilestonesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMilestoneRequestDto,
  ): Promise<MilestoneDto> {
    return this.commandBus.execute(
      new CreateMilestoneCommand(workspaceId, user.id, dto.description, dto.amountCents, parseLocalDate(dto.targetDate), {
        accountId: dto.accountId,
        categoryId: dto.categoryId,
      }),
    );
  }

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MilestoneDto[]> {
    return this.queryBus.execute(new GetMilestonesQuery(workspaceId, user.id));
  }

  @Patch(':milestoneId')
  update(
    @Param('workspaceId') workspaceId: string,
    @Param('milestoneId') milestoneId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMilestoneRequestDto,
  ): Promise<MilestoneDto> {
    return this.commandBus.execute(
      new UpdateMilestoneCommand(milestoneId, workspaceId, user.id, {
        description: dto.description,
        amountCents: dto.amountCents,
        targetDate: dto.targetDate ? parseLocalDate(dto.targetDate) : undefined,
        accountId: dto.accountId,
        categoryId: dto.categoryId,
        isPaid: dto.isPaid,
      }),
    );
  }

  @Delete(':milestoneId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @Param('workspaceId') workspaceId: string,
    @Param('milestoneId') milestoneId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(new DeleteMilestoneCommand(milestoneId, workspaceId, user.id));
  }
}

@Controller('workspaces/:workspaceId/safe-to-spend')
@UseGuards(JwtAuthGuard)
export class SafeToSpendController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  get(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SafeToSpendDto> {
    return this.queryBus.execute(new GetSafeToSpendQuery(workspaceId, user.id));
  }
}
