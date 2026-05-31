import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { CommonModule } from '@common/common.module';
import { CategoriesController } from './interface';
import {
  CreateCategoryGroupHandler,
  UpdateCategoryGroupHandler,
  CreateCategoryHandler,
  UpdateCategoryHandler,
  ArchiveCategoryHandler,
  GetCategoryGroupsHandler,
  GetPopularCategoriesHandler,
} from './application';
import { CategoryRepositoryImpl } from './infrastructure';
import { CategoryExceptionFilter } from './interface/filters/category-exception.filter';

const commandHandlers = [
  CreateCategoryGroupHandler,
  UpdateCategoryGroupHandler,
  CreateCategoryHandler,
  UpdateCategoryHandler,
  ArchiveCategoryHandler,
];
const queryHandlers = [GetCategoryGroupsHandler, GetPopularCategoriesHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule],
  controllers: [CategoriesController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    {
      provide: 'ICategoryRepository',
      useClass: CategoryRepositoryImpl,
    },
    {
      provide: APP_FILTER,
      useClass: CategoryExceptionFilter,
    },
  ],
  exports: ['ICategoryRepository'],
})
export class CategoriesModule {}
