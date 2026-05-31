import { InvalidArgumentException } from '@common/domain/exceptions';

export class InvalidPlanException extends InvalidArgumentException {
  constructor(plan: string) {
    super(`Invalid subscription plan: ${plan}`);
  }
}
