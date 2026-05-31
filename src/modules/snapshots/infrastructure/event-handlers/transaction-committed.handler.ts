import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { TransactionCreatedEvent, TransactionDeletedEvent } from '@modules/transactions/domain';
import { SnapshotService } from '../snapshot.service';

@EventsHandler(TransactionCreatedEvent, TransactionDeletedEvent)
export class TransactionCommittedSnapshotHandler
  implements IEventHandler<TransactionCreatedEvent | TransactionDeletedEvent> {
  private readonly logger = new Logger(TransactionCommittedSnapshotHandler.name);

  constructor(private readonly snapshotService: SnapshotService) {}

  async handle(event: TransactionCreatedEvent | TransactionDeletedEvent): Promise<void> {
    try {
      await this.snapshotService.refreshForWorkspace(event.workspaceId, new Date());
    } catch (err) {
      this.logger.error(
        `Failed to refresh snapshot for workspace ${event.workspaceId}: ${(err as Error).message}`,
      );
    }
  }
}
