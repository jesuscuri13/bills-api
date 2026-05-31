import { InvalidArgumentException } from '@common/domain/exceptions';

export class CategoryGroupNotFoundException extends InvalidArgumentException {
  constructor(id: string) {
    super(`Category group not found: ${id}`);
  }
}
