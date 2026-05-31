import { InvalidArgumentException } from '@common/domain/exceptions';

export class TransactionNotFoundException extends InvalidArgumentException {
  constructor(id: string) {
    super(`Transaction not found: ${id}`);
  }
}
