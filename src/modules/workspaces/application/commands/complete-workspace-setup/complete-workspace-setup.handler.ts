import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceNotFoundException } from '@modules/workspaces/domain';
import { CompleteWorkspaceSetupCommand } from './complete-workspace-setup.command';
import type { WorkspaceDto } from '../../dto/workspace.dto';

@CommandHandler(CompleteWorkspaceSetupCommand)
export class CompleteWorkspaceSetupHandler implements ICommandHandler<CompleteWorkspaceSetupCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CompleteWorkspaceSetupCommand): Promise<WorkspaceDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member || member.getRoleValue() === 'VIEWER') {
      throw new ForbiddenException('Permisos insuficientes para completar la configuración del workspace');
    }

    const workspace = await this.workspaceRepository.findWorkspaceById(command.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundException(command.workspaceId);

    workspace.completeSetup();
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
