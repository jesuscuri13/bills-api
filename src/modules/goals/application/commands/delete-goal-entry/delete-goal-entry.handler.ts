import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { IGoalRepository } from '@modules/goals/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GoalNotFoundException } from '@modules/goals/domain';
import { DeleteGoalEntryCommand } from './delete-goal-entry.command';

@CommandHandler(DeleteGoalEntryCommand)
export class DeleteGoalEntryHandler implements ICommandHandler<DeleteGoalEntryCommand> {
  constructor(
    @Inject('IGoalRepository') private readonly goalRepository: IGoalRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: DeleteGoalEntryCommand): Promise<void> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const goal = await this.goalRepository.findById(command.goalId);
    if (!goal || goal.workspaceId !== command.workspaceId) throw new GoalNotFoundException(command.goalId);

    const entry = await this.goalRepository.findEntryById(command.entryId);
    if (!entry || entry.goalId !== command.goalId) throw new NotFoundException('Movimiento no encontrado');

    entry.softDelete();
    await this.goalRepository.softDeleteEntry(entry);
  }
}
