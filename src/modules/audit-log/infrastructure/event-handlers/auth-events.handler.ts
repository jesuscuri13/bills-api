import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { UserRegisteredDomainEvent, UserLoggedInDomainEvent } from '@modules/auth/domain';
import { AuditLogService } from '../audit-log.service';

@EventsHandler(UserRegisteredDomainEvent, UserLoggedInDomainEvent)
export class AuthEventsAuditHandler
  implements IEventHandler<UserRegisteredDomainEvent | UserLoggedInDomainEvent> {
  constructor(private readonly auditLog: AuditLogService) {}

  async handle(event: UserRegisteredDomainEvent | UserLoggedInDomainEvent): Promise<void> {
    if (event instanceof UserRegisteredDomainEvent) {
      await this.auditLog.write({
        userId: event.userId,
        action: 'USER_CREATED',
        entityType: 'User',
        entityId: event.userId,
        metadata: { email: event.email, name: event.name },
      });
    } else {
      await this.auditLog.write({
        userId: event.userId,
        action: 'LOGIN',
        entityType: 'User',
        entityId: event.userId,
      });
    }
  }
}
