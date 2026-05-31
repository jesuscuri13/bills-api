import { CategoryType } from '../value-objects';
import { SystemCategoryException } from '../exceptions';

export interface CategoryPersistenceProps {
  id: string;
  workspaceId: string;
  groupId?: string | null;
  name: string;
  type: string;
  icon?: string | null;
  color?: string | null;
  sortOrder: number;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class Category {
  id!: string;
  workspaceId!: string;
  groupId?: string | null;
  name!: string;
  type!: CategoryType;
  icon?: string | null;
  color?: string | null;
  sortOrder!: number;
  isSystem!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    name: string,
    type: string,
    options?: {
      groupId?: string;
      icon?: string;
      color?: string;
      sortOrder?: number;
    },
  ): Category {
    const category = new Category();
    category.id = id;
    category.workspaceId = workspaceId;
    category.name = name;
    category.type = CategoryType.create(type);
    category.groupId = options?.groupId ?? null;
    category.icon = options?.icon ?? null;
    category.color = options?.color ?? null;
    category.sortOrder = options?.sortOrder ?? 0;
    category.isSystem = false;
    category.createdAt = new Date();
    category.updatedAt = new Date();
    return category;
  }

  static createFromPersistence(props: CategoryPersistenceProps): Category {
    const category = new Category();
    category.id = props.id;
    category.workspaceId = props.workspaceId;
    category.groupId = props.groupId;
    category.name = props.name;
    category.type = CategoryType.create(props.type);
    category.icon = props.icon;
    category.color = props.color;
    category.sortOrder = props.sortOrder;
    category.isSystem = props.isSystem;
    category.createdAt = props.createdAt;
    category.updatedAt = props.updatedAt;
    category.deletedAt = props.deletedAt;
    return category;
  }

  updateDetails(
    name: string,
    options?: { groupId?: string | null; icon?: string | null; color?: string | null },
  ): void {
    this.name = name;
    if (options?.groupId !== undefined) this.groupId = options.groupId;
    if (options?.icon !== undefined) this.icon = options.icon;
    if (options?.color !== undefined) this.color = options.color;
    this.updatedAt = new Date();
  }

  archive(): void {
    if (this.isSystem) throw new SystemCategoryException(this.id);
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  getTypeValue(): string {
    return this.type.getValue();
  }
}
