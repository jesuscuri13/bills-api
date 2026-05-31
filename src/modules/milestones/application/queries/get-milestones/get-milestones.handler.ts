import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetMilestonesQuery } from './get-milestones.query';
import { MilestoneDto } from '../../dto';
import { toMilestoneDto } from '../../mappers/milestone.mapper';

@QueryHandler(GetMilestonesQuery)
export class GetMilestonesHandler implements IQueryHandler<GetMilestonesQuery> {
  constructor(
    @Inject('IMilestoneRepository') private readonly milestoneRepository: IMilestoneRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetMilestonesQuery): Promise<MilestoneDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(query.workspaceId, query.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const milestones = await this.milestoneRepository.findByWorkspaceId(query.workspaceId);
    return milestones.map(toMilestoneDto);
  }
}
