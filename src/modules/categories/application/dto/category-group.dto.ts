import type { CategoryDto } from './category.dto';

export class CategoryGroupDto {
  id!: string;
  workspaceId!: string;
  name!: string;
  color?: string | null;
  sortOrder!: number;
  isIncome!: boolean;
  categories!: CategoryDto[];
  createdAt!: Date;
  updatedAt!: Date;
}
