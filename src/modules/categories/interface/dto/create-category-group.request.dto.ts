export class CreateCategoryGroupRequestDto {
  name!: string;
  isIncome!: boolean;
  color?: string;
  sortOrder?: number;
}
