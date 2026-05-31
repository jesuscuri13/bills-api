import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { MilestoneNotFoundException } from '@modules/milestones/domain';
import { UpdateMilestoneCommand } from './update-milestone.command';
import { MilestoneDto } from '../../dto';
import { toMilestoneDto } from '../../mappers/milestone.mapper';

@CommandHandler(UpdateMilestoneCommand)
export class UpdateMilestoneHandler implements ICommandHandler<UpdateMilestoneCommand> {
  constructor(
    @Inject('IMilestoneRepository') private readonly milestoneRepository: IMilestoneRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: UpdateMilestoneCommand): Promise<MilestoneDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const milestone = await this.milestoneRepository.findById(command.milestoneId);
    if (!milestone || milestone.workspaceId !== command.workspaceId) throw new MilestoneNotFoundException(command.milestoneId);

    milestone.update(command.updates);
    const saved = await this.milestoneRepository.update(milestone);
    return toMilestoneDto(saved);
  }
}
