import type { Category } from '@modules/categories/domain';
import type { CategoryGroup } from '@modules/categories/domain';
import { CategoryDto } from '../dto/category.dto';
import { CategoryGroupDto } from '../dto/category-group.dto';

export function toCategoryDto(category: Category): CategoryDto {
  const dto = new CategoryDto();
  dto.id = category.id;
  dto.workspaceId = category.workspaceId;
  dto.groupId = category.groupId;
  dto.name = category.name;
  dto.type = category.getTypeValue();
  dto.icon = category.icon;
  dto.color = category.color;
  dto.sortOrder = category.sortOrder;
  dto.isSystem = category.isSystem;
  dto.createdAt = category.createdAt;
  dto.updatedAt = category.updatedAt;
  return dto;
}

export function toCategoryGroupDto(group: CategoryGroup, categories: CategoryDto[] = []): CategoryGroupDto {
  const dto = new CategoryGroupDto();
  dto.id = group.id;
  dto.workspaceId = group.workspaceId;
  dto.name = group.name;
  dto.color = group.color;
  dto.sortOrder = group.sortOrder;
  dto.isIncome = group.isIncome;
  dto.categories = categories;
  dto.createdAt = group.createdAt;
  dto.updatedAt = group.updatedAt;
  return dto;
}
