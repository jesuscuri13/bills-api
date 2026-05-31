export interface CategoryGroupPersistenceProps {
  id: string;
  workspaceId: string;
  name: string;
  color?: string | null;
  sortOrder: number;
  isIncome: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class CategoryGroup {
  id!: string;
  workspaceId!: string;
  name!: string;
  color?: string | null;
  sortOrder!: number;
  isIncome!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  private constructor() {}

  static create(
    id: string,
    workspaceId: string,
    name: string,
    isIncome: boolean,
    options?: { color?: string; sortOrder?: number },
  ): CategoryGroup {
    const group = new CategoryGroup();
    group.id = id;
    group.workspaceId = workspaceId;
    group.name = name;
    group.isIncome = isIncome;
    group.color = options?.color ?? null;
    group.sortOrder = options?.sortOrder ?? 0;
    group.createdAt = new Date();
    group.updatedAt = new Date();
    return group;
  }

  static createFromPersistence(props: CategoryGroupPersistenceProps): CategoryGroup {
    const group = new CategoryGroup();
    group.id = props.id;
    group.workspaceId = props.workspaceId;
    group.name = props.name;
    group.color = props.color;
    group.sortOrder = props.sortOrder;
    group.isIncome = props.isIncome;
    group.createdAt = props.createdAt;
    group.updatedAt = props.updatedAt;
    group.deletedAt = props.deletedAt;
    return group;
  }

  updateDetails(name: string, options?: { color?: string | null }): void {
    this.name = name;
    if (options?.color !== undefined) this.color = options.color;
    this.updatedAt = new Date();
  }

  archive(): void {
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }
}
