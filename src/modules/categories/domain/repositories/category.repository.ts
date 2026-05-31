import type { CategoryGroup } from '../entities/category-group.entity';
import type { Category } from '../entities/category.entity';

export interface ICategoryRepository {
  saveGroup(group: CategoryGroup): Promise<CategoryGroup>;
  updateGroup(group: CategoryGroup): Promise<CategoryGroup>;
  findGroupById(id: string): Promise<CategoryGroup | null>;
  findGroupsByWorkspaceId(workspaceId: string): Promise<CategoryGroup[]>;

  save(category: Category): Promise<Category>;
  update(category: Category): Promise<Category>;
  findById(id: string): Promise<Category | null>;
  findByWorkspaceId(workspaceId: string): Promise<Category[]>;
}
