import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IInvitationRepository } from '@modules/workspace-invitations/domain';
import {
  InvitationNotFoundException,
  InvitationExpiredException,
} from '@modules/workspace-invitations/domain';
import { DeclineInvitationCommand } from './decline-invitation.command';
import { toInvitationDto } from '../../mappers/invitation.mapper';
import type { InvitationDto } from '../../dto';

@CommandHandler(DeclineInvitationCommand)
export class DeclineInvitationHandler implements ICommandHandler<DeclineInvitationCommand> {
  constructor(
    @Inject('IInvitationRepository')
    private readonly invitationRepo: IInvitationRepository,
  ) {}

  async execute(cmd: DeclineInvitationCommand): Promise<InvitationDto> {
    const invitation = await this.invitationRepo.findByToken(cmd.token);
    if (!invitation || !invitation.isPending()) {
      throw new InvitationNotFoundException(cmd.token);
    }

    if (invitation.isExpired()) throw new InvitationExpiredException();

    if (invitation.email !== cmd.userEmail.toLowerCase().trim()) {
      throw new ForbiddenException('Esta invitación fue enviada a otro correo electrónico');
    }

    invitation.decline();
    const saved = await this.invitationRepo.save(invitation);
    return toInvitationDto(saved);
  }
}
