import { ForbiddenException } from '@nestjs/common';

export class RecurringNotAllowedException extends ForbiddenException {
  constructor() {
    super('Recurring transactions are not available on the current plan');
  }
}
