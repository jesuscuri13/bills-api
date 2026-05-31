import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetPopularCategoriesQuery } from './get-popular-categories.query';
import { CategoryDto } from '../../dto';

@QueryHandler(GetPopularCategoriesQuery)
export class GetPopularCategoriesHandler implements IQueryHandler<GetPopularCategoriesQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetPopularCategoriesQuery): Promise<CategoryDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const grouped = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        workspaceId: query.workspaceId,
        type: query.type as never,
        categoryId: { not: null },
        isHidden: false,
        deletedAt: null,
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: query.limit,
    });

    if (grouped.length === 0) return [];

    const categoryIds = grouped.map((g) => g.categoryId!);

    const categories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds }, deletedAt: null },
    });

    const byId = new Map(categories.map((c) => [c.id, c]));

    return categoryIds
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((c) => {
        const dto = new CategoryDto();
        dto.id = c!.id;
        dto.workspaceId = c!.workspaceId;
        dto.groupId = c!.groupId;
        dto.name = c!.name;
        dto.type = c!.type;
        dto.icon = c!.icon;
        dto.color = c!.color;
        dto.sortOrder = c!.sortOrder;
        dto.isSystem = c!.isSystem;
        dto.createdAt = c!.createdAt;
        dto.updatedAt = c!.updatedAt;
        return dto;
      });
  }
}
