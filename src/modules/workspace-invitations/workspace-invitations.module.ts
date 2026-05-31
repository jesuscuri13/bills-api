import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_FILTER } from '@nestjs/core';
import { CommonModule } from '@common/common.module';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { AuthModule } from '@modules/auth/auth.module';
import { InvitationRepositoryImpl } from './infrastructure/repositories/invitation.repository';
import { InviteMemberHandler } from './application/commands/invite-member/invite-member.handler';
import { AcceptInvitationHandler } from './application/commands/accept-invitation/accept-invitation.handler';
import { DeclineInvitationHandler } from './application/commands/decline-invitation/decline-invitation.handler';
import { CancelInvitationHandler } from './application/commands/cancel-invitation/cancel-invitation.handler';
import { ListInvitationsHandler } from './application/queries/list-invitations/list-invitations.handler';
import { WorkspaceInvitationsController } from './interface/controllers/workspace-invitations.controller';
import { InvitationTokenController } from './interface/controllers/invitation-token.controller';
import { InvitationExceptionFilter } from './interface/filters/invitation-exception.filter';

const commandHandlers = [
  InviteMemberHandler, AcceptInvitationHandler, DeclineInvitationHandler, CancelInvitationHandler,
];
const queryHandlers = [ListInvitationsHandler];

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule, AuthModule],
  controllers: [WorkspaceInvitationsController, InvitationTokenController],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    { provide: 'IInvitationRepository', useClass: InvitationRepositoryImpl },
    { provide: APP_FILTER, useClass: InvitationExceptionFilter },
  ],
})
export class WorkspaceInvitationsModule {}
