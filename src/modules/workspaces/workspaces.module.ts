import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';

import { WorkspacesController } from './interface/workspaces.controller';
import { WorkspaceMembersController } from './interface/workspace-members.controller';
import { CreateWorkspaceHandler, RenameWorkspaceHandler, UpdateWorkspaceSettingsHandler, CompleteWorkspaceSetupHandler } from './application/commands';
import { GetWorkspaceHandler, GetUserWorkspacesHandler, GetBudgetStatusHandler } from './application/queries';
import { ListMembersHandler } from './application/queries/list-members/list-members.handler';
import { ChangeMemberRoleHandler } from './application/commands/change-member-role/change-member-role.handler';
import { RemoveMemberHandler } from './application/commands/remove-member/remove-member.handler';
import { WorkspaceRepository } from './infrastructure';
import { WorkspaceExceptionFilter } from './interface/filters/workspace-exception.filter';
import { AuthModule } from '@modules/auth/auth.module';

@Module({
  imports: [CqrsModule, SubscriptionsModule, AuthModule],
  controllers: [WorkspacesController, WorkspaceMembersController],
  providers: [
    CreateWorkspaceHandler,
    RenameWorkspaceHandler,
    UpdateWorkspaceSettingsHandler,
    CompleteWorkspaceSetupHandler,
    GetWorkspaceHandler,
    GetUserWorkspacesHandler,
    GetBudgetStatusHandler,
    ListMembersHandler,
    ChangeMemberRoleHandler,
    RemoveMemberHandler,
    {
      provide: 'IWorkspaceRepository',
      useClass: WorkspaceRepository,
    },
    {
      provide: APP_FILTER,
      useClass: WorkspaceExceptionFilter,
    },
  ],
  exports: ['IWorkspaceRepository'],
})
export class WorkspacesModule {}
