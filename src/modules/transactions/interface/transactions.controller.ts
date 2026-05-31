import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, HttpCode } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateTransactionCommand,
  DeleteTransactionCommand,
  EditTransactionCommand,
  GetTransactionQuery,
  GetTransactionsQuery,
  GetSuggestionsQuery,
  TransactionDto,
} from '../application';
import type { SuggestionsDto } from '../application/queries/get-suggestions/get-suggestions.handler';
import { CreateTransactionRequestDto, EditTransactionRequestDto } from './dto';

// Normalize any ISO date string to UTC midnight, ignoring time/timezone components
function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr.substring(0, 10) + 'T00:00:00.000Z');
}

@Controller('workspaces/:workspaceId/transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTransactionRequestDto,
  ): Promise<TransactionDto> {
    return this.commandBus.execute(
      new CreateTransactionCommand(workspaceId, user.id, parseLocalDate(dto.date), dto.description, dto.type, dto.amountCents, dto.accountId, {
        comment: dto.comment,
        categoryId: dto.categoryId,
        contactId: dto.contactId,
        toAccountId: dto.toAccountId,
      }),
    );
  }

  @Patch(':transactionId')
  async edit(
    @Param('workspaceId') workspaceId: string,
    @Param('transactionId') transactionId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EditTransactionRequestDto,
  ): Promise<TransactionDto> {
    return this.commandBus.execute(
      new EditTransactionCommand(transactionId, workspaceId, user.id, parseLocalDate(dto.date), dto.description, dto.type, dto.amountCents, dto.accountId, {
        comment: dto.comment,
        categoryId: dto.categoryId,
        contactId: dto.contactId,
        toAccountId: dto.toAccountId,
      }),
    );
  }

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('accountId') accountId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('contactId') contactId?: string,
    @Query('type') type?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('includeHidden') includeHidden?: string,
  ): Promise<TransactionDto[]> {
    return this.queryBus.execute(
      new GetTransactionsQuery(workspaceId, user.id, {
        accountId,
        categoryId,
        contactId,
        type,
        dateFrom: dateFrom ? parseLocalDate(dateFrom) : undefined,
        dateTo: dateTo ? parseLocalDate(dateTo) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
        offset: offset ? parseInt(offset, 10) : undefined,
        includeHidden: includeHidden === 'true',
      }),
    );
  }

  @Get(':transactionId')
  async getOne(
    @Param('workspaceId') workspaceId: string,
    @Param('transactionId') transactionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TransactionDto> {
    return this.queryBus.execute(new GetTransactionQuery(transactionId, workspaceId, user.id));
  }

  @Get('suggestions')
  getSuggestions(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SuggestionsDto> {
    return this.queryBus.execute(new GetSuggestionsQuery(workspaceId, user.id));
  }

  @Delete(':transactionId')
  @HttpCode(204)
  async delete(
    @Param('workspaceId') workspaceId: string,
    @Param('transactionId') transactionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(new DeleteTransactionCommand(transactionId, workspaceId, user.id));
  }
}
