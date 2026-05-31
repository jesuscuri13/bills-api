import { InvalidArgumentException } from '@common/domain/exceptions';

export class ContactNotFoundException extends InvalidArgumentException {
  constructor(id: string) {
    super(`Contact not found: ${id}`);
  }
}
