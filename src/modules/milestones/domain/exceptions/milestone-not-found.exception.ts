import { NotFoundException } from '@nestjs/common';

export class MilestoneNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`Milestone ${id} not found`);
  }
}
