import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('AuditLog Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let workspaceId: string;
  let accountId: string;
  let userId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany({});
    await prisma.dailySnapshot.deleteMany({});
    await prisma.accountBalance.deleteMany({});
    await prisma.loanRecord.deleteMany({});
    await prisma.accountEntry.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.recurringTransaction.deleteMany({});
    await prisma.contact.deleteMany({});
    await prisma.paymentTransaction.deleteMany({});
    await prisma.paymentMethod.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    await prisma.planConfig.upsert({
      where: { plan: 'FREE' },
      update: {},
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 1, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: false, canUseRecurring: true,
        canInviteMembers: false, canViewReports: true, canManageContacts: true,
        displayName: 'Plan Gratuito',
      },
    });

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'audituser@example.com', password: 'Password123', name: 'Audit User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'audituser@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;
    userId = loginRes.body.userId;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`);

    workspaceId = workspacesRes.body[0].id;

    const accountCreateRes = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/accounts`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Efectivo', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

    accountId = accountCreateRes.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── Audit log creation via events ────────────────────────────────────────

  describe('Audit log auto-creation', () => {
    it('should log USER_CREATED and LOGIN events on register+login', async () => {
      await new Promise((r) => setTimeout(r, 200));

      const logs = await prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });

      const actions = logs.map((l) => l.action);
      expect(actions).toContain('USER_CREATED');
      expect(actions).toContain('LOGIN');
    });

    it('should log WORKSPACE_CREATED event on registration', async () => {
      await new Promise((r) => setTimeout(r, 200));

      const logs = await prisma.auditLog.findMany({
        where: { workspaceId, action: 'WORKSPACE_CREATED' },
      });

      expect(logs).toHaveLength(1);
      expect(logs[0].entityType).toBe('Workspace');
    });

    it('should log TRANSACTION_CREATED when a transaction is posted', async () => {
      const TODAY = new Date().toISOString().split('T')[0];

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Gasto', type: 'EXPENSE', amountCents: 5000, accountId })
        .expect(201);

      await new Promise((r) => setTimeout(r, 200));

      const logs = await prisma.auditLog.findMany({
        where: { workspaceId, action: 'TRANSACTION_CREATED' },
      });

      expect(logs).toHaveLength(1);
      expect(logs[0].entityType).toBe('Transaction');
      expect((logs[0].metadata as Record<string, unknown>)?.type).toBe('EXPENSE');
    });

    it('should log TRANSACTION_DELETED when a transaction is deleted', async () => {
      const TODAY = new Date().toISOString().split('T')[0];

      const txRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'A borrar', type: 'INCOME', amountCents: 1000, accountId });

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/${txRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      await new Promise((r) => setTimeout(r, 200));

      const deletedLogs = await prisma.auditLog.findMany({
        where: { workspaceId, action: 'TRANSACTION_DELETED' },
      });

      expect(deletedLogs).toHaveLength(1);
      expect(deletedLogs[0].entityId).toBe(txRes.body.id);
    });
  });

  // ─── GET /workspaces/:id/audit-logs ───────────────────────────────────────

  describe('GET /workspaces/:id/audit-logs', () => {
    it('should return audit logs for workspace members', async () => {
      await new Promise((r) => setTimeout(r, 200));

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/audit-logs`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0].action).toBeDefined();
      expect(res.body[0].createdAt).toBeDefined();
    });

    it('should return 403 for non-member workspace', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/nonexistent/audit-logs`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);
    });

    it('should respect limit query param', async () => {
      const TODAY = new Date().toISOString().split('T')[0];
      // Create 3 transactions to generate audit logs
      for (let i = 0; i < 3; i++) {
        await request(app.getHttpServer())
          .post(`/workspaces/${workspaceId}/transactions`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ date: TODAY, description: `T${i}`, type: 'INCOME', amountCents: 1000, accountId });
      }

      await new Promise((r) => setTimeout(r, 300));

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/audit-logs?limit=2`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(2);
    });
  });

  // ─── GET /admin/audit-logs ────────────────────────────────────────────────

  describe('GET /admin/audit-logs', () => {
    it('should return 403 for non-admin users', async () => {
      await request(app.getHttpServer())
        .get('/admin/audit-logs')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);
    });
  });
});
