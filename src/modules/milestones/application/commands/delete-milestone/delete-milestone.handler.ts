import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { MilestoneNotFoundException } from '@modules/milestones/domain';
import { DeleteMilestoneCommand } from './delete-milestone.command';

@CommandHandler(DeleteMilestoneCommand)
export class DeleteMilestoneHandler implements ICommandHandler<DeleteMilestoneCommand> {
  constructor(
    @Inject('IMilestoneRepository') private readonly milestoneRepository: IMilestoneRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: DeleteMilestoneCommand): Promise<void> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const milestone = await this.milestoneRepository.findById(command.milestoneId);
    if (!milestone || milestone.workspaceId !== command.workspaceId) throw new MilestoneNotFoundException(command.milestoneId);

    milestone.softDelete();
    await this.milestoneRepository.update(milestone);
  }
}
