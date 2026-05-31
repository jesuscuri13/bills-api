import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateGoalCommand, UpdateGoalCommand, DeleteGoalCommand,
  CreateGoalEntryCommand, DeleteGoalEntryCommand,
  GetGoalsQuery, GoalDto, GoalEntryDto,
} from '../application';
import { CreateGoalRequestDto, UpdateGoalRequestDto, CreateGoalEntryRequestDto } from './dto';

function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr.substring(0, 10) + 'T00:00:00.000Z');
}

@Controller('workspaces/:workspaceId/goals')
@UseGuards(JwtAuthGuard)
export class GoalsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<GoalDto[]> {
    return this.queryBus.execute(new GetGoalsQuery(workspaceId, user.id));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGoalRequestDto,
  ): Promise<GoalDto> {
    return this.commandBus.execute(
      new CreateGoalCommand(workspaceId, user.id, dto.name, dto.targetAmountCents, {
        emoji: dto.emoji,
        color: dto.color,
        type: dto.type,
        status: dto.status,
        priority: dto.priority,
        targetDate: dto.targetDate ? parseLocalDate(dto.targetDate) : null,
        monthlyTargetCents: dto.monthlyTargetCents,
        linkedAccountId: dto.linkedAccountId,
        notes: dto.notes,
      }),
    );
  }

  @Patch(':goalId')
  update(
    @Param('workspaceId') workspaceId: string,
    @Param('goalId') goalId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateGoalRequestDto,
  ): Promise<GoalDto> {
    return this.commandBus.execute(
      new UpdateGoalCommand(goalId, workspaceId, user.id, {
        name: dto.name,
        emoji: dto.emoji,
        color: dto.color,
        type: dto.type,
        status: dto.status,
        priority: dto.priority,
        targetAmountCents: dto.targetAmountCents,
        targetDate: dto.targetDate !== undefined ? (dto.targetDate ? parseLocalDate(dto.targetDate) : null) : undefined,
        monthlyTargetCents: dto.monthlyTargetCents,
        notes: dto.notes,
      }),
    );
  }

  @Delete(':goalId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @Param('workspaceId') workspaceId: string,
    @Param('goalId') goalId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(new DeleteGoalCommand(goalId, workspaceId, user.id));
  }

  @Post(':goalId/entries')
  @HttpCode(HttpStatus.CREATED)
  createEntry(
    @Param('workspaceId') workspaceId: string,
    @Param('goalId') goalId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGoalEntryRequestDto,
  ): Promise<GoalEntryDto> {
    return this.commandBus.execute(
      new CreateGoalEntryCommand(goalId, workspaceId, user.id, dto.amountCents, parseLocalDate(dto.date), {
        note: dto.note,
        sourceAccountId: dto.sourceAccountId,
      }),
    );
  }

  @Delete(':goalId/entries/:entryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteEntry(
    @Param('workspaceId') workspaceId: string,
    @Param('goalId') goalId: string,
    @Param('entryId') entryId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(new DeleteGoalEntryCommand(entryId, goalId, workspaceId, user.id));
  }
}
