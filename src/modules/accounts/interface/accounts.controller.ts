import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateAccountCommand,
  UpdateAccountCommand,
  ArchiveAccountCommand,
  GetAccountQuery,
  GetAccountsQuery,
  AccountDto,
} from '../application';
import { CreateAccountRequestDto, UpdateAccountRequestDto } from './dto';

@Controller('workspaces/:workspaceId/accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAccountRequestDto,
  ): Promise<AccountDto> {
    return this.commandBus.execute(
      new CreateAccountCommand(workspaceId, user.id, dto.name, dto.type, dto.currencyCode, dto.initialBalanceCents, {
        institutionId: dto.institutionId,
        creditLimitCents: dto.creditLimitCents,
        accountNumber: dto.accountNumber,
        color: dto.color,
        icon: dto.icon,
        sortOrder: dto.sortOrder,
      }),
    );
  }

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AccountDto[]> {
    return this.queryBus.execute(new GetAccountsQuery(workspaceId, user.id));
  }

  @Get(':accountId')
  async getOne(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AccountDto> {
    return this.queryBus.execute(new GetAccountQuery(accountId, workspaceId, user.id));
  }

  @Patch(':accountId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAccountRequestDto,
  ): Promise<AccountDto> {
    return this.commandBus.execute(
      new UpdateAccountCommand(accountId, workspaceId, user.id, dto.name, {
        color: dto.color,
        icon: dto.icon,
        accountNumber: dto.accountNumber,
      }),
    );
  }

  @Delete(':accountId')
  async archive(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AccountDto> {
    return this.commandBus.execute(new ArchiveAccountCommand(accountId, workspaceId, user.id));
  }
}
