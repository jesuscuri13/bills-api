import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { CategoryNotFoundException, SystemCategoryException } from '@modules/categories/domain';
import { ArchiveCategoryCommand } from './archive-category.command';
import { CategoryDto } from '../../dto';
import { toCategoryDto } from '../../mappers/category.mapper';

@CommandHandler(ArchiveCategoryCommand)
export class ArchiveCategoryHandler implements ICommandHandler<ArchiveCategoryCommand> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: ArchiveCategoryCommand): Promise<CategoryDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const category = await this.categoryRepository.findById(command.categoryId);
    if (!category || category.workspaceId !== command.workspaceId) {
      throw new CategoryNotFoundException(command.categoryId);
    }

    try {
      category.archive();
    } catch (e) {
      if (e instanceof SystemCategoryException) throw new BadRequestException(e.message);
      throw e;
    }

    const updated = await this.categoryRepository.update(category);
    return toCategoryDto(updated);
  }
}
