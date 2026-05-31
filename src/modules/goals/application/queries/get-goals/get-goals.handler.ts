import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IGoalRepository } from '@modules/goals/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetGoalsQuery } from './get-goals.query';
import { GoalDto } from '../../dto/goal.dto';
import { toGoalDto } from '../../mappers/goal.mapper';

@QueryHandler(GetGoalsQuery)
export class GetGoalsHandler implements IQueryHandler<GetGoalsQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IGoalRepository') private readonly goalRepository: IGoalRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetGoalsQuery): Promise<GoalDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(query.workspaceId, query.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const goals = await this.goalRepository.findByWorkspaceId(query.workspaceId);
    if (goals.length === 0) return [];

    const sums = await this.prisma.goalEntry.groupBy({
      by: ['goalId'],
      where: { goalId: { in: goals.map((g) => g.id) }, deletedAt: null },
      _sum: { amountCents: true },
    });
    const sumMap = new Map(sums.map((s) => [s.goalId, s._sum.amountCents ?? 0]));

    return goals.map((g) => toGoalDto(g, sumMap.get(g.id) ?? 0));
  }
}
