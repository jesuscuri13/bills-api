import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateContactCommand,
  UpdateContactCommand,
  ArchiveContactCommand,
  GetContactsQuery,
  GetContactQuery,
  ContactDto,
} from '../application';
import { CreateContactRequestDto, UpdateContactRequestDto } from './dto';

@Controller('workspaces/:workspaceId/contacts')
@UseGuards(JwtAuthGuard)
export class ContactsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateContactRequestDto,
  ): Promise<ContactDto> {
    return this.commandBus.execute(
      new CreateContactCommand(workspaceId, user.id, dto.name, { notes: dto.notes }),
    );
  }

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ContactDto[]> {
    return this.queryBus.execute(new GetContactsQuery(workspaceId, user.id));
  }

  @Get(':contactId')
  async getOne(
    @Param('workspaceId') workspaceId: string,
    @Param('contactId') contactId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ContactDto> {
    return this.queryBus.execute(new GetContactQuery(contactId, workspaceId, user.id));
  }

  @Patch(':contactId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('contactId') contactId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateContactRequestDto,
  ): Promise<ContactDto> {
    return this.commandBus.execute(
      new UpdateContactCommand(contactId, workspaceId, user.id, dto.name, { notes: dto.notes, openingDebtCents: dto.openingDebtCents }),
    );
  }

  @Delete(':contactId')
  async archive(
    @Param('workspaceId') workspaceId: string,
    @Param('contactId') contactId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ContactDto> {
    return this.commandBus.execute(new ArchiveContactCommand(contactId, workspaceId, user.id));
  }
}
