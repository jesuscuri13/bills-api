import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CommonModule } from '@common/common.module';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { SnapshotService } from './infrastructure/snapshot.service';
import { TransactionCommittedSnapshotHandler } from './infrastructure/event-handlers/transaction-committed.handler';
import { GetDailySnapshotsHandler } from './application/queries/get-daily-snapshots/get-daily-snapshots.handler';
import { GetAccountBalancesHandler } from './application/queries/get-account-balances/get-account-balances.handler';
import { SnapshotsController } from './interface/controllers/snapshots.controller';

@Module({
  imports: [CqrsModule, CommonModule, WorkspacesModule, AccountsModule],
  controllers: [SnapshotsController],
  providers: [
    SnapshotService,
    TransactionCommittedSnapshotHandler,
    GetDailySnapshotsHandler,
    GetAccountBalancesHandler,
  ],
})
export class SnapshotsModule {}
