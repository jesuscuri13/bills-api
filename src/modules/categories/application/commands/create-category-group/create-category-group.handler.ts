import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ICategoryRepository } from '@modules/categories/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { CategoryGroup } from '@modules/categories/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateCategoryGroupCommand } from './create-category-group.command';
import { CategoryGroupDto } from '../../dto';
import { toCategoryGroupDto } from '../../mappers/category.mapper';

@CommandHandler(CreateCategoryGroupCommand)
export class CreateCategoryGroupHandler implements ICommandHandler<CreateCategoryGroupCommand> {
  constructor(
    @Inject('ICategoryRepository')
    private readonly categoryRepository: ICategoryRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateCategoryGroupCommand): Promise<CategoryGroupDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const group = CategoryGroup.create(
      generateId(),
      command.workspaceId,
      command.name,
      command.isIncome,
      command.options,
    );

    const saved = await this.categoryRepository.saveGroup(group);
    return toCategoryGroupDto(saved);
  }
}
