import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { WorkspaceCreatedDomainEvent, MemberAddedDomainEvent } from '@modules/workspaces/domain';
import { AuditLogService } from '../audit-log.service';

@EventsHandler(WorkspaceCreatedDomainEvent, MemberAddedDomainEvent)
export class WorkspaceEventsAuditHandler
  implements IEventHandler<WorkspaceCreatedDomainEvent | MemberAddedDomainEvent> {
  constructor(private readonly auditLog: AuditLogService) {}

  async handle(event: WorkspaceCreatedDomainEvent | MemberAddedDomainEvent): Promise<void> {
    if (event instanceof WorkspaceCreatedDomainEvent) {
      await this.auditLog.write({
        userId: event.userId,
        action: 'WORKSPACE_CREATED',
        workspaceId: event.workspaceId,
        entityType: 'Workspace',
        entityId: event.workspaceId,
        metadata: { name: event.name },
      });
    } else {
      await this.auditLog.write({
        userId: event.userId,
        action: 'MEMBER_JOINED',
        workspaceId: event.workspaceId,
        entityType: 'WorkspaceMember',
        entityId: event.userId,
        metadata: { role: event.role },
      });
    }
  }
}
