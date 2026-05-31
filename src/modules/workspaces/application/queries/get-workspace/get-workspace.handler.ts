import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceNotFoundException } from '@modules/workspaces/domain';
import { GetWorkspaceQuery } from './get-workspace.query';
import { WorkspaceDto } from '@modules/workspaces/application';

@QueryHandler(GetWorkspaceQuery)
export class GetWorkspaceHandler
  implements IQueryHandler<GetWorkspaceQuery>
{
  constructor(
    @Inject('IWorkspaceRepository')
    private workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetWorkspaceQuery): Promise<WorkspaceDto> {
    // 1. Encontrar workspace
    const workspace = await this.workspaceRepository.findWorkspaceById(
      query.workspaceId,
    );

    if (!workspace) {
      throw new WorkspaceNotFoundException(query.workspaceId);
    }

    // 2. Verificar que el usuario es miembro
    const member =
      await this.workspaceRepository.findMemberByWorkspaceAndUser(
        query.workspaceId,
        query.userId,
      );

    if (!member) {
      throw new WorkspaceNotFoundException(query.workspaceId);
    }

    // 3. Retornar DTO
    return {
      id: workspace.id,
      name: workspace.name,
      currency: workspace.getCurrencyCode(),
      description: workspace.description,
      isActive: workspace.isActive,
      weekendMultiplier: workspace.weekendMultiplier,
      monthlyBudgetCents: workspace.monthlyBudgetCents ?? null,
      setupCompletedAt: workspace.setupCompletedAt?.toISOString() ?? null,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
    };
  }
}
