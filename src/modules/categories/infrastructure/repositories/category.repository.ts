import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { ICategoryRepository } from '@modules/categories/domain';
import { Category, CategoryGroup } from '@modules/categories/domain';
import type {
  CategoryGroup as PrismaCategoryGroup,
  Category as PrismaCategory,
} from '@prisma/client';

@Injectable()
export class CategoryRepositoryImpl implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async saveGroup(group: CategoryGroup): Promise<CategoryGroup> {
    const raw = await this.prisma.categoryGroup.create({
      data: {
        id: group.id,
        workspaceId: group.workspaceId,
        name: group.name,
        color: group.color ?? null,
        sortOrder: group.sortOrder,
        isIncome: group.isIncome,
      },
    });
    return this.toGroupDomain(raw);
  }

  async updateGroup(group: CategoryGroup): Promise<CategoryGroup> {
    const raw = await this.prisma.categoryGroup.update({
      where: { id: group.id },
      data: {
        name: group.name,
        color: group.color ?? null,
        sortOrder: group.sortOrder,
        updatedAt: group.updatedAt,
        deletedAt: group.deletedAt ?? null,
      },
    });
    return this.toGroupDomain(raw);
  }

  async findGroupById(id: string): Promise<CategoryGroup | null> {
    const raw = await this.prisma.categoryGroup.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toGroupDomain(raw) : null;
  }

  async findGroupsByWorkspaceId(workspaceId: string): Promise<CategoryGroup[]> {
    const rows = await this.prisma.categoryGroup.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toGroupDomain(r));
  }

  async save(category: Category): Promise<Category> {
    const raw = await this.prisma.category.create({
      data: {
        id: category.id,
        workspaceId: category.workspaceId,
        groupId: category.groupId ?? null,
        name: category.name,
        type: category.getTypeValue() as PrismaCategory['type'],
        icon: category.icon ?? null,
        color: category.color ?? null,
        sortOrder: category.sortOrder,
        isSystem: category.isSystem,
      },
    });
    return this.toCategoryDomain(raw);
  }

  async update(category: Category): Promise<Category> {
    const raw = await this.prisma.category.update({
      where: { id: category.id },
      data: {
        groupId: category.groupId ?? null,
        name: category.name,
        icon: category.icon ?? null,
        color: category.color ?? null,
        sortOrder: category.sortOrder,
        updatedAt: category.updatedAt,
        deletedAt: category.deletedAt ?? null,
      },
    });
    return this.toCategoryDomain(raw);
  }

  async findById(id: string): Promise<Category | null> {
    const raw = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toCategoryDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map((r) => this.toCategoryDomain(r));
  }

  private toGroupDomain(raw: PrismaCategoryGroup): CategoryGroup {
    return CategoryGroup.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      name: raw.name,
      color: raw.color,
      sortOrder: raw.sortOrder,
      isIncome: raw.isIncome,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }

  private toCategoryDomain(raw: PrismaCategory): Category {
    return Category.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      groupId: raw.groupId,
      name: raw.name,
      type: raw.type,
      icon: raw.icon,
      color: raw.color,
      sortOrder: raw.sortOrder,
      isSystem: raw.isSystem,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }
}
