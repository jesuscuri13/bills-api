import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IGoalRepository } from '@modules/goals/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GoalNotFoundException } from '@modules/goals/domain';
import { UpdateGoalCommand } from './update-goal.command';
import { GoalDto } from '../../dto/goal.dto';
import { toGoalDto } from '../../mappers/goal.mapper';

@CommandHandler(UpdateGoalCommand)
export class UpdateGoalHandler implements ICommandHandler<UpdateGoalCommand> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IGoalRepository') private readonly goalRepository: IGoalRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: UpdateGoalCommand): Promise<GoalDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const goal = await this.goalRepository.findById(command.goalId);
    if (!goal || goal.workspaceId !== command.workspaceId) throw new GoalNotFoundException(command.goalId);

    goal.update(command.options);
    const saved = await this.goalRepository.update(goal);

    const agg = await this.prisma.goalEntry.aggregate({
      _sum: { amountCents: true },
      where: { goalId: saved.id, deletedAt: null },
    });
    return toGoalDto(saved, agg._sum.amountCents ?? 0);
  }
}
