import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetUserWorkspacesQuery } from './get-user-workspaces.query';
import { WorkspaceDto } from '@modules/workspaces/application';

@QueryHandler(GetUserWorkspacesQuery)
export class GetUserWorkspacesHandler
  implements IQueryHandler<GetUserWorkspacesQuery>
{
  constructor(
    @Inject('IWorkspaceRepository')
    private workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetUserWorkspacesQuery): Promise<WorkspaceDto[]> {
    const workspaces =
      await this.workspaceRepository.findWorkspacesByUserId(query.userId);

    return workspaces.map((ws) => ({
      id: ws.id,
      name: ws.name,
      currency: ws.getCurrencyCode(),
      description: ws.description,
      isActive: ws.isActive,
      weekendMultiplier: ws.weekendMultiplier,
      monthlyBudgetCents: ws.monthlyBudgetCents ?? null,
      setupCompletedAt: ws.setupCompletedAt?.toISOString() ?? null,
      createdAt: ws.createdAt,
      updatedAt: ws.updatedAt,
    }));
  }
}
