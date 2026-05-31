import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CommonModule } from './common/common.module';
import { AuthModule } from './modules/auth/auth.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { WorkspacesModule } from './modules/workspaces/workspaces.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ContactsModule } from './modules/contacts/contacts.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { RecurringTransactionsModule } from './modules/recurring-transactions/recurring-transactions.module';
import { SnapshotsModule } from './modules/snapshots/snapshots.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { WorkspaceInvitationsModule } from './modules/workspace-invitations/workspace-invitations.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ExportModule } from './modules/export/export.module';
import { AdminModule } from './modules/admin/admin.module';
import { MilestonesModule } from './modules/milestones/milestones.module';
import { GoalsModule } from './modules/goals/goals.module';

@Module({
  imports: [
    CommonModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),
    CqrsModule,
    EventEmitterModule.forRoot(),
    AuthModule,
    WorkspacesModule,
    SubscriptionsModule,
    PaymentsModule,
    AccountsModule,
    CategoriesModule,
    ContactsModule,
    TransactionsModule,
    RecurringTransactionsModule,
    SnapshotsModule,
    AuditLogModule,
    WorkspaceInvitationsModule,
    ProfileModule,
    ReportsModule,
    ExportModule,
    AdminModule,
    MilestonesModule,
    GoalsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
