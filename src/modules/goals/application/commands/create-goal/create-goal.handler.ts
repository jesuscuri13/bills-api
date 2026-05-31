import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IGoalRepository } from '@modules/goals/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Goal } from '@modules/goals/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateGoalCommand } from './create-goal.command';
import { GoalDto } from '../../dto/goal.dto';
import { toGoalDto } from '../../mappers/goal.mapper';

@CommandHandler(CreateGoalCommand)
export class CreateGoalHandler implements ICommandHandler<CreateGoalCommand> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IGoalRepository') private readonly goalRepository: IGoalRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateGoalCommand): Promise<GoalDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const goal = Goal.create(generateId(), command.workspaceId, command.name, command.targetAmountCents, command.options);
    const saved = await this.goalRepository.save(goal);
    return toGoalDto(saved, 0);
  }
}
