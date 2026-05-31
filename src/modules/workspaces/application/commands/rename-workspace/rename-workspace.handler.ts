import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceNotFoundException } from '@modules/workspaces/domain';
import { RenameWorkspaceCommand } from './rename-workspace.command';
import { WorkspaceDto } from '../../dto/workspace.dto';

@CommandHandler(RenameWorkspaceCommand)
export class RenameWorkspaceHandler implements ICommandHandler<RenameWorkspaceCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: RenameWorkspaceCommand): Promise<WorkspaceDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );

    if (!member || member.getRoleValue() !== 'OWNER') {
      throw new ForbiddenException('Solo el propietario puede renombrar el workspace');
    }

    const workspace = await this.workspaceRepository.findWorkspaceById(command.workspaceId);
    if (!workspace) {
      throw new WorkspaceNotFoundException(command.workspaceId);
    }

    workspace.updateName(command.newName);
    const updated = await this.workspaceRepository.saveWorkspace(workspace);

    return {
      id: updated.id,
      name: updated.name,
      currency: updated.getCurrencyCode(),
      description: updated.description,
      isActive: updated.isActive,
      weekendMultiplier: updated.weekendMultiplier,
      monthlyBudgetCents: updated.monthlyBudgetCents ?? null,
      setupCompletedAt: updated.setupCompletedAt?.toISOString() ?? null,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }
}
