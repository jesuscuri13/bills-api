import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IGoalRepository } from '@modules/goals/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GoalEntry, GoalNotFoundException } from '@modules/goals/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateGoalEntryCommand } from './create-goal-entry.command';
import { GoalEntryDto } from '../../dto/goal-entry.dto';
import { toGoalEntryDto } from '../../mappers/goal.mapper';

@CommandHandler(CreateGoalEntryCommand)
export class CreateGoalEntryHandler implements ICommandHandler<CreateGoalEntryCommand> {
  constructor(
    @Inject('IGoalRepository') private readonly goalRepository: IGoalRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateGoalEntryCommand): Promise<GoalEntryDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const goal = await this.goalRepository.findById(command.goalId);
    if (!goal || goal.workspaceId !== command.workspaceId) throw new GoalNotFoundException(command.goalId);

    const entry = GoalEntry.create(generateId(), command.goalId, command.amountCents, command.date, command.options);
    const saved = await this.goalRepository.saveEntry(entry);
    return toGoalEntryDto(saved);
  }
}
