import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { RemoveMemberCommand } from './remove-member.command';

@CommandHandler(RemoveMemberCommand)
export class RemoveMemberHandler implements ICommandHandler<RemoveMemberCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(cmd: RemoveMemberCommand): Promise<void> {
    const requester = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.requesterId,
    );
    if (!requester) throw new ForbiddenException('No eres miembro de este workspace');
    if (!requester.role.isOwner()) throw new ForbiddenException('Solo el propietario puede eliminar miembros');

    const target = await this.workspaceRepo.findMemberById(cmd.memberId);
    if (!target || target.workspaceId !== cmd.workspaceId) {
      throw new BadRequestException('Miembro no encontrado en este workspace');
    }
    if (target.userId === cmd.requesterId) {
      throw new BadRequestException('No puedes eliminarte a ti mismo del workspace');
    }

    await this.workspaceRepo.deleteMember(cmd.memberId);
  }
}
