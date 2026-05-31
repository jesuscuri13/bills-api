import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { TransactionCreatedEvent, TransactionDeletedEvent } from '@modules/transactions/domain';
import { AuditLogService } from '../audit-log.service';

@EventsHandler(TransactionCreatedEvent, TransactionDeletedEvent)
export class TransactionEventsAuditHandler
  implements IEventHandler<TransactionCreatedEvent | TransactionDeletedEvent> {
  constructor(private readonly auditLog: AuditLogService) {}

  async handle(event: TransactionCreatedEvent | TransactionDeletedEvent): Promise<void> {
    if (event instanceof TransactionCreatedEvent) {
      await this.auditLog.write({
        userId: event.userId,
        action: 'TRANSACTION_CREATED',
        workspaceId: event.workspaceId,
        entityType: 'Transaction',
        entityId: event.transactionId,
        metadata: { type: event.type, amountCents: event.amountCents },
      });
    } else {
      await this.auditLog.write({
        userId: event.userId,
        action: 'TRANSACTION_DELETED',
        workspaceId: event.workspaceId,
        entityType: 'Transaction',
        entityId: event.transactionId,
      });
    }
  }
}
