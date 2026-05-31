import { InvalidArgumentException } from '@common/domain/exceptions';

export class CategoryNotFoundException extends InvalidArgumentException {
  constructor(id: string) {
    super(`Category not found: ${id}`);
  }
}
