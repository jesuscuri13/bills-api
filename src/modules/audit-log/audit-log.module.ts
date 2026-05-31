import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CommonModule } from '@common/common.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AuditLogService } from './infrastructure/audit-log.service';
import { AuthEventsAuditHandler } from './infrastructure/event-handlers/auth-events.handler';
import { WorkspaceEventsAuditHandler } from './infrastructure/event-handlers/workspace-events.handler';
import { TransactionEventsAuditHandler } from './infrastructure/event-handlers/transaction-events.handler';
import { GetAuditLogsHandler } from './application/queries/get-audit-logs/get-audit-logs.handler';
import { AuditLogController } from './interface/controllers/audit-log.controller';

@Module({
  imports: [CqrsModule, CommonModule, AuthModule],
  controllers: [AuditLogController],
  providers: [
    AuditLogService,
    AuthEventsAuditHandler,
    WorkspaceEventsAuditHandler,
    TransactionEventsAuditHandler,
    GetAuditLogsHandler,
  ],
})
export class AuditLogModule {}
