import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetCategoryGroupsQuery } from './get-category-groups.query';
import { CategoryGroupDto } from '../../dto';
import { toCategoryDto, toCategoryGroupDto } from '../../mappers/category.mapper';

@QueryHandler(GetCategoryGroupsQuery)
export class GetCategoryGroupsHandler implements IQueryHandler<GetCategoryGroupsQuery> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetCategoryGroupsQuery): Promise<CategoryGroupDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const [groups, categories] = await Promise.all([
      this.categoryRepository.findGroupsByWorkspaceId(query.workspaceId),
      this.categoryRepository.findByWorkspaceId(query.workspaceId),
    ]);

    const categoryDtos = categories.map(toCategoryDto);

    // Group categories by groupId
    const byGroup = new Map<string, typeof categoryDtos>();
    const ungrouped: typeof categoryDtos = [];

    for (const cat of categoryDtos) {
      if (cat.groupId) {
        const list = byGroup.get(cat.groupId) ?? [];
        list.push(cat);
        byGroup.set(cat.groupId, list);
      } else {
        ungrouped.push(cat);
      }
    }

    const result = groups.map((g) => toCategoryGroupDto(g, byGroup.get(g.id) ?? []));

    // Append a virtual group for ungrouped categories if any exist
    if (ungrouped.length > 0) {
      const virtualGroup = new CategoryGroupDto();
      virtualGroup.id = 'ungrouped';
      virtualGroup.workspaceId = query.workspaceId;
      virtualGroup.name = 'Sin grupo';
      virtualGroup.color = null;
      virtualGroup.sortOrder = 9999;
      virtualGroup.isIncome = false;
      virtualGroup.categories = ungrouped;
      virtualGroup.createdAt = new Date(0);
      virtualGroup.updatedAt = new Date(0);
      result.push(virtualGroup);
    }

    return result;
  }
}
