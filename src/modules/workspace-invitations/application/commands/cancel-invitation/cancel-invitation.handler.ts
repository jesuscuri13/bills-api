import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import { InvitationNotFoundException } from '@modules/workspace-invitations/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { CancelInvitationCommand } from './cancel-invitation.command';

@CommandHandler(CancelInvitationCommand)
export class CancelInvitationHandler implements ICommandHandler<CancelInvitationCommand> {
  constructor(
    @Inject('IInvitationRepository')
    private readonly invitationRepo: IInvitationRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(cmd: CancelInvitationCommand): Promise<void> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canManageMembers()) throw new ForbiddenException('Permisos insuficientes');

    const invitation = await this.invitationRepo.findById(cmd.invitationId);
    if (!invitation || invitation.workspaceId !== cmd.workspaceId) {
      throw new InvitationNotFoundException(cmd.invitationId);
    }

    invitation.cancel();
    await this.invitationRepo.save(invitation);
  }
}
