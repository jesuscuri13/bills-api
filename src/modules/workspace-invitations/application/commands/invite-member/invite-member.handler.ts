import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { IUserRepository } from '@modules/auth/domain';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import {
  WorkspaceInvitation,
  AlreadyMemberException,
  InvitationAlreadyPendingException,
  MemberLimitExceededException,
  InvitationsNotAllowedException,
} from '@modules/workspace-invitations/domain';
import { PrismaService } from '@common/infrastructure/prisma';
import { generateId } from '@common/utils/id-generator';
import { InviteMemberCommand } from './invite-member.command';
import { toInvitationDto } from '../../mappers/invitation.mapper';
import type { InvitationDto } from '../../dto';
import crypto from 'crypto';

@CommandHandler(InviteMemberCommand)
export class InviteMemberHandler implements ICommandHandler<InviteMemberCommand> {
  constructor(
    @Inject('IInvitationRepository')
    private readonly invitationRepo: IInvitationRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(cmd: InviteMemberCommand): Promise<InvitationDto> {
    // 1. Requester must be OWNER or ADMIN
    const requester = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.invitedById,
    );
    if (!requester) throw new ForbiddenException('No eres miembro de este workspace');
    if (!requester.role.canManageMembers()) throw new ForbiddenException('Permisos insuficientes');

    // 2. Check plan allows invitations
    const workspace = await this.workspaceRepo.findWorkspaceById(cmd.workspaceId);
    if (!workspace) throw new ForbiddenException('Workspace no encontrado');

    const subscription = await this.prisma.subscription.findFirst({
      where: { userId: { in: await this.getOwnerIds(cmd.workspaceId) } },
    });
    const planConfig = subscription
      ? await this.prisma.planConfig.findUnique({ where: { plan: subscription.plan } })
      : null;

    if (planConfig && !planConfig.canInviteMembers) {
      throw new InvitationsNotAllowedException();
    }

    // 3. Check member limit
    const currentMembers = await this.workspaceRepo.findMembersByWorkspace(cmd.workspaceId);
    if (planConfig && currentMembers.length >= planConfig.maxMembersPerWorkspace) {
      throw new MemberLimitExceededException();
    }

    const normalizedEmail = cmd.email.toLowerCase().trim();

    // 4. Check email is not already a member
    const existingUser = await this.userRepo.findByEmail(normalizedEmail);
    if (existingUser) {
      const existingMember = await this.workspaceRepo.findMemberByWorkspaceAndUser(
        cmd.workspaceId, existingUser.id,
      );
      if (existingMember) throw new AlreadyMemberException(normalizedEmail);
    }

    // 5. Check no pending invitation for this email
    const existing = await this.invitationRepo.findPendingByEmail(cmd.workspaceId, normalizedEmail);
    if (existing) throw new InvitationAlreadyPendingException(normalizedEmail);

    // 6. Create invitation
    const token = crypto.randomBytes(32).toString('hex');
    const invitation = WorkspaceInvitation.create(
      generateId(), cmd.workspaceId, cmd.invitedById, normalizedEmail, token, cmd.role,
    );

    const saved = await this.invitationRepo.save(invitation);
    return toInvitationDto(saved);
  }

  private async getOwnerIds(workspaceId: string): Promise<string[]> {
    const members = await this.workspaceRepo.findMembersByWorkspace(workspaceId);
    return members
      .filter((m) => m.role.isOwner())
      .map((m) => m.userId);
  }
}
