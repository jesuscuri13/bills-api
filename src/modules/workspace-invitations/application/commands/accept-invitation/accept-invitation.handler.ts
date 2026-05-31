import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import {
  InvitationNotFoundException,
  InvitationExpiredException,
  AlreadyMemberException,
} from '@modules/workspace-invitations/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceMember } from '@modules/workspaces/domain';
import { WorkspaceRoleEnum } from '@modules/workspaces/domain';
import { MemberAddedDomainEvent } from '@modules/workspaces/domain';
import { generateId } from '@common/utils/id-generator';
import { AcceptInvitationCommand } from './accept-invitation.command';
import { toInvitationDto } from '../../mappers/invitation.mapper';
import type { InvitationDto } from '../../dto';

@CommandHandler(AcceptInvitationCommand)
export class AcceptInvitationHandler implements ICommandHandler<AcceptInvitationCommand> {
  constructor(
    @Inject('IInvitationRepository')
    private readonly invitationRepo: IInvitationRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: AcceptInvitationCommand): Promise<InvitationDto> {
    const invitation = await this.invitationRepo.findByToken(cmd.token);
    if (!invitation || !invitation.isPending()) {
      throw new InvitationNotFoundException(cmd.token);
    }

    if (invitation.isExpired()) throw new InvitationExpiredException();

    // Email must match the invited address
    if (invitation.email !== cmd.userEmail.toLowerCase().trim()) {
      throw new ForbiddenException('Esta invitación fue enviada a otro correo electrónico');
    }

    // Check not already a member
    const existingMember = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      invitation.workspaceId, cmd.userId,
    );
    if (existingMember) throw new AlreadyMemberException(cmd.userEmail);

    // Create workspace member
    const roleEnum = invitation.role as WorkspaceRoleEnum;
    const member = WorkspaceMember.create(generateId(), invitation.workspaceId, cmd.userId, roleEnum);
    await this.workspaceRepo.saveMember(member);

    // Mark invitation accepted
    invitation.accept();
    const saved = await this.invitationRepo.save(invitation);

    this.eventBus.publish(
      new MemberAddedDomainEvent(invitation.workspaceId, cmd.userId, roleEnum),
    );

    return toInvitationDto(saved);
  }
}
