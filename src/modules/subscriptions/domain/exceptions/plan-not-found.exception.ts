import { InvalidArgumentException } from '@common/domain/exceptions';

export class PlanNotFoundException extends InvalidArgumentException {
  constructor(planId: string) {
    super(`Plan configuration not found: ${planId}`);
  }
}
