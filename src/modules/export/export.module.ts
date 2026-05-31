import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { WorkspacesModule } from '@modules/workspaces/workspaces.module';
import { ExportTransactionsHandler } from './application/queries/export-transactions/export-transactions.handler';
import { ExportController } from './interface/export.controller';

@Module({
  imports: [CqrsModule, WorkspacesModule],
  controllers: [ExportController],
  providers: [ExportTransactionsHandler],
})
export class ExportModule {}
