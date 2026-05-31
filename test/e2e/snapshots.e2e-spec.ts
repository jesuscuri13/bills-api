import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';
import { SnapshotService } from '../../src/modules/snapshots/infrastructure/snapshot.service';

describe('Snapshots Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let snapshotService: SnapshotService;
  let accessToken: string;
  let workspaceId: string;
  let accountId: string;

  const TODAY = new Date().toISOString().split('T')[0];
  const YESTERDAY = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
    snapshotService = moduleFixture.get<SnapshotService>(SnapshotService);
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
      .send({ email: 'snapuser@example.com', password: 'Password123', name: 'Snap User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'snapuser@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;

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

  // ─── DailySnapshot auto-generation ────────────────────────────────────────

  describe('DailySnapshot — auto generated on transaction', () => {
    it('should create daily snapshot and account balance when transaction is created', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Ingreso', type: 'INCOME', amountCents: 50000, accountId })
        .expect(201);

      // Small delay to let async event handler run
      await new Promise((r) => setTimeout(r, 200));

      const snapshot = await prisma.dailySnapshot.findFirst({
        where: { workspaceId, deletedAt: null },
      });
      expect(snapshot).not.toBeNull();
      expect(Math.round(Number(snapshot!.totalBalance) * 100)).toBe(50000);
      expect(Math.round(Number(snapshot!.dailyDiff) * 100)).toBe(50000);

      const accountSnap = await prisma.accountBalance.findFirst({
        where: { accountId, deletedAt: null },
      });
      expect(accountSnap).not.toBeNull();
      expect(Math.round(Number(accountSnap!.balance) * 100)).toBe(50000);
    });

    it('should update snapshot total when a second transaction is created', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'T1', type: 'INCOME', amountCents: 30000, accountId });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'T2', type: 'INCOME', amountCents: 20000, accountId });

      await new Promise((r) => setTimeout(r, 300));

      const snapshot = await prisma.dailySnapshot.findFirst({ where: { workspaceId, deletedAt: null } });
      expect(Math.round(Number(snapshot!.totalBalance) * 100)).toBe(50000);
    });

    it('should update snapshot after transaction is deleted', async () => {
      const txRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'T1', type: 'INCOME', amountCents: 50000, accountId });

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/${txRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      await new Promise((r) => setTimeout(r, 300));

      const snapshot = await prisma.dailySnapshot.findFirst({ where: { workspaceId, deletedAt: null } });
      expect(Math.round(Number(snapshot!.totalBalance) * 100)).toBe(0);
    });
  });

  // ─── GET /workspaces/:id/snapshots ────────────────────────────────────────

  describe('GET /workspaces/:id/snapshots', () => {
    it('should return daily snapshots for date range', async () => {
      await snapshotService.refreshForWorkspace(workspaceId, new Date());

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/snapshots?from=${TODAY}&to=${TODAY}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].workspaceId).toBe(workspaceId);
      expect(res.body[0].date).toBe(TODAY);
      expect(typeof res.body[0].totalBalanceCents).toBe('number');
      expect(typeof res.body[0].dailyDiffCents).toBe('number');
    });

    it('should return empty array when no snapshots in range', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/snapshots?from=${YESTERDAY}&to=${YESTERDAY}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(0);
    });

    it('should return 403 for non-member', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/nonexistent/snapshots?from=${TODAY}&to=${TODAY}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);
    });
  });

  // ─── GET account balance history ──────────────────────────────────────────

  describe('GET /workspaces/:id/accounts/:accountId/balance-history', () => {
    it('should return account balance history', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Ingreso', type: 'INCOME', amountCents: 75000, accountId });

      await new Promise((r) => setTimeout(r, 200));

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts/${accountId}/balance-history?from=${TODAY}&to=${TODAY}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].accountId).toBe(accountId);
      expect(res.body[0].balanceCents).toBe(75000);
      expect(res.body[0].date).toBe(TODAY);
    });

    it('should return 400 for unknown account', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts/nonexistent/balance-history?from=${TODAY}&to=${TODAY}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });
});
