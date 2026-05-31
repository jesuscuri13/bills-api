import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { CategoryGroupNotFoundException } from '@modules/categories/domain';
import { UpdateCategoryGroupCommand } from './update-category-group.command';
import { CategoryGroupDto } from '../../dto';
import { toCategoryGroupDto } from '../../mappers/category.mapper';

@CommandHandler(UpdateCategoryGroupCommand)
export class UpdateCategoryGroupHandler implements ICommandHandler<UpdateCategoryGroupCommand> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: UpdateCategoryGroupCommand): Promise<CategoryGroupDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const group = await this.categoryRepository.findGroupById(command.groupId);
    if (!group || group.workspaceId !== command.workspaceId) {
      throw new CategoryGroupNotFoundException(command.groupId);
    }

    group.updateDetails(command.name, command.options);
    const updated = await this.categoryRepository.updateGroup(group);
    return toCategoryGroupDto(updated);
  }
}
