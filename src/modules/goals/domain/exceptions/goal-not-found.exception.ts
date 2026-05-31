import { NotFoundException } from '@nestjs/common';

export class GoalNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`Meta no encontrada: ${id}`);
  }
}
