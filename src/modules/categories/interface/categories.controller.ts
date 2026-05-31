import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  CreateCategoryGroupCommand,
  UpdateCategoryGroupCommand,
  CreateCategoryCommand,
  UpdateCategoryCommand,
  ArchiveCategoryCommand,
  GetCategoryGroupsQuery,
  GetPopularCategoriesQuery,
  CategoryGroupDto,
  CategoryDto,
} from '../application';
import {
  CreateCategoryGroupRequestDto,
  UpdateCategoryGroupRequestDto,
  CreateCategoryRequestDto,
  UpdateCategoryRequestDto,
} from './dto';

@Controller('workspaces/:workspaceId/categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  // ── Popular ────────────────────────────────────────────────────────────────

  @Get('popular')
  async getPopular(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query('type') type: string,
    @Query('limit') limitRaw?: string,
  ): Promise<CategoryDto[]> {
    if (!type || !['EXPENSE', 'INCOME'].includes(type)) {
      throw new BadRequestException('El parámetro type es requerido y debe ser EXPENSE o INCOME');
    }
    const limit = limitRaw ? Math.min(Math.max(parseInt(limitRaw, 10) || 6, 1), 50) : 6;
    return this.queryBus.execute(new GetPopularCategoriesQuery(workspaceId, user.id, type, limit));
  }

  // ── Groups ─────────────────────────────────────────────────────────────────

  @Get('groups')
  async listGroups(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CategoryGroupDto[]> {
    return this.queryBus.execute(new GetCategoryGroupsQuery(workspaceId, user.id));
  }

  @Post('groups')
  async createGroup(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCategoryGroupRequestDto,
  ): Promise<CategoryGroupDto> {
    return this.commandBus.execute(
      new CreateCategoryGroupCommand(workspaceId, user.id, dto.name, dto.isIncome, {
        color: dto.color,
        sortOrder: dto.sortOrder,
      }),
    );
  }

  @Patch('groups/:groupId')
  async updateGroup(
    @Param('workspaceId') workspaceId: string,
    @Param('groupId') groupId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateCategoryGroupRequestDto,
  ): Promise<CategoryGroupDto> {
    return this.commandBus.execute(
      new UpdateCategoryGroupCommand(groupId, workspaceId, user.id, dto.name, {
        color: dto.color,
      }),
    );
  }

  // ── Categories ─────────────────────────────────────────────────────────────

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCategoryRequestDto,
  ): Promise<CategoryDto> {
    return this.commandBus.execute(
      new CreateCategoryCommand(workspaceId, user.id, dto.name, dto.type, {
        groupId: dto.groupId,
        icon: dto.icon,
        color: dto.color,
        sortOrder: dto.sortOrder,
      }),
    );
  }

  @Patch(':categoryId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('categoryId') categoryId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateCategoryRequestDto,
  ): Promise<CategoryDto> {
    return this.commandBus.execute(
      new UpdateCategoryCommand(categoryId, workspaceId, user.id, dto.name, {
        groupId: dto.groupId,
        icon: dto.icon,
        color: dto.color,
      }),
    );
  }

  @Delete(':categoryId')
  async archive(
    @Param('workspaceId') workspaceId: string,
    @Param('categoryId') categoryId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CategoryDto> {
    return this.commandBus.execute(
      new ArchiveCategoryCommand(categoryId, workspaceId, user.id),
    );
  }
}
