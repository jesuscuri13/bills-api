import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { CreateRecurringCommand } from '@modules/recurring-transactions/application/commands/create-recurring/create-recurring.command';
import { UpdateRecurringCommand } from '@modules/recurring-transactions/application/commands/update-recurring/update-recurring.command';
import { DeleteRecurringCommand } from '@modules/recurring-transactions/application/commands/delete-recurring/delete-recurring.command';
import { ListRecurringQuery } from '@modules/recurring-transactions/application/queries/list-recurring/list-recurring.query';
import { GetRecurringQuery } from '@modules/recurring-transactions/application/queries/get-recurring/get-recurring.query';
import type { RecurringTransactionDto } from '@modules/recurring-transactions/application/dto';
import { CreateRecurringRequestDto } from '../dto/create-recurring.request.dto';
import { UpdateRecurringRequestDto } from '../dto/update-recurring.request.dto';
import type { RecurringFrequency, TransactionType } from '@modules/recurring-transactions/domain';

@Controller('workspaces/:workspaceId/recurring')
@UseGuards(JwtAuthGuard)
export class RecurringTransactionsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: CreateRecurringRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecurringTransactionDto> {
    return this.commandBus.execute(
      new CreateRecurringCommand(
        workspaceId,
        user.id,
        dto.description,
        dto.type as TransactionType,
        dto.amountCents,
        dto.accountId,
        dto.frequency as RecurringFrequency,
        dto.interval,
        dto.startDate,
        {
          toAccountId: dto.toAccountId,
          categoryId: dto.categoryId,
          contactId: dto.contactId,
          endDate: dto.endDate,
        },
      ),
    );
  }

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecurringTransactionDto[]> {
    return this.queryBus.execute(new ListRecurringQuery(workspaceId, user.id));
  }

  @Get(':recurringId')
  getOne(
    @Param('workspaceId') workspaceId: string,
    @Param('recurringId') recurringId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecurringTransactionDto> {
    return this.queryBus.execute(new GetRecurringQuery(workspaceId, user.id, recurringId));
  }

  @Patch(':recurringId')
  update(
    @Param('workspaceId') workspaceId: string,
    @Param('recurringId') recurringId: string,
    @Body() dto: UpdateRecurringRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecurringTransactionDto> {
    return this.commandBus.execute(
      new UpdateRecurringCommand(workspaceId, user.id, recurringId, dto),
    );
  }

  @Delete(':recurringId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('workspaceId') workspaceId: string,
    @Param('recurringId') recurringId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(
      new DeleteRecurringCommand(workspaceId, user.id, recurringId),
    );
  }
}
