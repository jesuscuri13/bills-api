import { InvalidArgumentException } from '@common/domain/exceptions';

export class AccountNotFoundException extends InvalidArgumentException {
  constructor(id: string) {
    super(`Account not found: ${id}`);
  }
}
