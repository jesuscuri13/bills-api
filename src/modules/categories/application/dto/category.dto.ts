export class CategoryDto {
  id!: string;
  workspaceId!: string;
  groupId?: string | null;
  name!: string;
  type!: string;
  icon?: string | null;
  color?: string | null;
  sortOrder!: number;
  isSystem!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
