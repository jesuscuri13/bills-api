import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceNotFoundException } from '@modules/workspaces/domain';
import { UpdateWorkspaceSettingsCommand } from './update-workspace-settings.command';
import type { WorkspaceDto } from '../../dto/workspace.dto';

@CommandHandler(UpdateWorkspaceSettingsCommand)
export class UpdateWorkspaceSettingsHandler implements ICommandHandler<UpdateWorkspaceSettingsCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: UpdateWorkspaceSettingsCommand): Promise<WorkspaceDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId, command.userId,
    );
    if (!member || !['OWNER', 'ADMIN'].includes(member.getRoleValue())) {
      throw new ForbiddenException('Solo el propietario o administrador puede cambiar la configuración');
    }

    const workspace = await this.workspaceRepository.findWorkspaceById(command.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundException(command.workspaceId);

    if (command.weekendMultiplier !== undefined) {
      workspace.updateWeekendMultiplier(command.weekendMultiplier);
    }
    if (command.monthlyBudgetCents !== undefined) {
      workspace.updateMonthlyBudget(command.monthlyBudgetCents);
    }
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
