import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { CategoryNotFoundException } from '@modules/categories/domain';
import { UpdateCategoryCommand } from './update-category.command';
import { CategoryDto } from '../../dto';
import { toCategoryDto } from '../../mappers/category.mapper';

@CommandHandler(UpdateCategoryCommand)
export class UpdateCategoryHandler implements ICommandHandler<UpdateCategoryCommand> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: UpdateCategoryCommand): Promise<CategoryDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const category = await this.categoryRepository.findById(command.categoryId);
    if (!category || category.workspaceId !== command.workspaceId) {
      throw new CategoryNotFoundException(command.categoryId);
    }

    category.updateDetails(command.name, command.options);
    const updated = await this.categoryRepository.update(category);
    return toCategoryDto(updated);
  }
}
