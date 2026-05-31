import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Category } from '@modules/categories/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateCategoryCommand } from './create-category.command';
import { CategoryDto } from '../../dto';
import { toCategoryDto } from '../../mappers/category.mapper';

@CommandHandler(CreateCategoryCommand)
export class CreateCategoryHandler implements ICommandHandler<CreateCategoryCommand> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateCategoryCommand): Promise<CategoryDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const category = Category.create(
      generateId(),
      command.workspaceId,
      command.name,
      command.type,
      command.options,
    );

    const saved = await this.categoryRepository.save(category);
    return toCategoryDto(saved);
  }
}
