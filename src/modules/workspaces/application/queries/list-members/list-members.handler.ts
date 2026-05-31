import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import type { WorkspaceMemberDto } from '../../dto/workspace-member.dto';
import { ListMembersQuery } from './list-members.query';

@QueryHandler(ListMembersQuery)
export class ListMembersHandler implements IQueryHandler<ListMembersQuery> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(query: ListMembersQuery): Promise<WorkspaceMemberDto[]> {
    const requester = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.requesterId,
    );
    if (!requester) throw new ForbiddenException('No eres miembro de este workspace');

    const members = await this.workspaceRepo.findMembersByWorkspace(query.workspaceId);

    const dtos: WorkspaceMemberDto[] = [];
    for (const member of members) {
      const user = await this.userRepo.findById(member.userId);
      dtos.push({
        id: member.id,
        userId: member.userId,
        name: user?.name ?? 'Unknown',
        email: user?.getEmail() ?? '',
        role: member.getRoleValue(),
        joinedAt: member.joinedAt,
      });
    }
    return dtos;
  }
}
