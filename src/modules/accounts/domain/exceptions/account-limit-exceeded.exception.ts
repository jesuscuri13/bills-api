import { InvalidArgumentException } from '@common/domain/exceptions';

export class AccountLimitExceededException extends InvalidArgumentException {
  constructor(limit: number) {
    super(`Account limit reached for current plan (max: ${limit})`);
  }
}
