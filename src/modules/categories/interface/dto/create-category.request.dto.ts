export class CreateCategoryRequestDto {
  name!: string;
  type!: string;
  groupId?: string;
  icon?: string;
  color?: string;
  sortOrder?: number;
}
