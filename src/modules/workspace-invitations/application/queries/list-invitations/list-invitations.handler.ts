import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { ListInvitationsQuery } from './list-invitations.query';
import { toInvitationDto } from '../../mappers/invitation.mapper';
import type { InvitationDto } from '../../dto';

@QueryHandler(ListInvitationsQuery)
export class ListInvitationsHandler implements IQueryHandler<ListInvitationsQuery> {
  constructor(
    @Inject('IInvitationRepository')
    private readonly invitationRepo: IInvitationRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: ListInvitationsQuery): Promise<InvitationDto[]> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canManageMembers()) throw new ForbiddenException('Permisos insuficientes');

    const invitations = await this.invitationRepo.findPendingByWorkspace(query.workspaceId);
    return invitations.map(toInvitationDto);
  }
}
