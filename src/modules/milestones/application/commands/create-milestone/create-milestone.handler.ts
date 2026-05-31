import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { generateId } from '@common/utils/id-generator';
import type { IMilestoneRepository } from '@modules/milestones/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Milestone } from '@modules/milestones/domain';
import { CreateMilestoneCommand } from './create-milestone.command';
import { MilestoneDto } from '../../dto';
import { toMilestoneDto } from '../../mappers/milestone.mapper';

@CommandHandler(CreateMilestoneCommand)
export class CreateMilestoneHandler implements ICommandHandler<CreateMilestoneCommand> {
  constructor(
    @Inject('IMilestoneRepository') private readonly milestoneRepository: IMilestoneRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateMilestoneCommand): Promise<MilestoneDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const milestone = Milestone.create(generateId(), command.workspaceId, command.description, command.amountCents, command.targetDate, command.userId, command.options);
    const saved = await this.milestoneRepository.save(milestone);
    return toMilestoneDto(saved);
  }
}
