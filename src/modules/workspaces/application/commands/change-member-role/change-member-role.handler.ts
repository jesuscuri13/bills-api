import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { WorkspaceRoleEnum } from '@modules/workspaces/domain';
import type { WorkspaceMemberDto } from '../../dto/workspace-member.dto';
import type { IUserRepository } from '@modules/auth/domain/repositories/user.repository';
import { ChangeMemberRoleCommand } from './change-member-role.command';

@CommandHandler(ChangeMemberRoleCommand)
export class ChangeMemberRoleHandler implements ICommandHandler<ChangeMemberRoleCommand> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepo: IWorkspaceRepository,
    @Inject('IUserRepository')
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(cmd: ChangeMemberRoleCommand): Promise<WorkspaceMemberDto> {
    const requester = await this.workspaceRepo.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.requesterId,
    );
    if (!requester) throw new ForbiddenException('No eres miembro de este workspace');
    if (!requester.role.isOwner()) throw new ForbiddenException('Solo el propietario puede cambiar roles de miembros');

    const target = await this.workspaceRepo.findMemberById(cmd.memberId);
    if (!target || target.workspaceId !== cmd.workspaceId) {
      throw new BadRequestException('Miembro no encontrado en este workspace');
    }
    if (target.userId === cmd.requesterId) {
      throw new BadRequestException('No puedes cambiar tu propio rol');
    }
    if (!Object.values(WorkspaceRoleEnum).includes(cmd.newRole as WorkspaceRoleEnum)) {
      throw new BadRequestException(`Invalid role: ${cmd.newRole}`);
    }

    target.updateRole(cmd.newRole as WorkspaceRoleEnum);
    const saved = await this.workspaceRepo.saveMember(target);

    const user = await this.userRepo.findById(saved.userId);
    return {
      id: saved.id,
      userId: saved.userId,
      name: user?.name ?? 'Unknown',
      email: user?.getEmail() ?? '',
      role: saved.getRoleValue(),
      joinedAt: saved.joinedAt,
    };
  }
}
