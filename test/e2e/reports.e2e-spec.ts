import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Reports Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let workspaceId: string;
  let accountId: string;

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
    await prisma.accountEntry.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    await prisma.planConfig.upsert({
      where: { plan: 'FREE' },
      update: { canViewReports: true, canExportData: true },
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 1, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: true, canUseRecurring: false,
        canInviteMembers: false, canViewReports: true, canManageContacts: false,
        displayName: 'Plan Gratuito',
      },
    });

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'user@example.com', password: 'Password123', name: 'User' });
    const login = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.com', password: 'Password123' });
    token = login.body.accessToken;

    const ws = await request(app.getHttpServer()).get('/workspaces')
      .set('Authorization', `Bearer ${token}`);
    workspaceId = ws.body[0].id;

    const acctRes = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/accounts`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Cuenta', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });
    accountId = acctRes.body.id;

    // Create some transactions
    await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        accountId, type: 'INCOME', amountCents: 100000,
        description: 'Salario', date: '2026-04-01',
      });

    await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        accountId, type: 'EXPENSE', amountCents: 30000,
        description: 'Comida', date: '2026-04-15',
      });
  });

  afterAll(async () => { await app.close(); });

  describe('GET /workspaces/:id/reports/summary', () => {
    it('should return income, expense and net', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/reports/summary?from=2026-04-01&to=2026-04-30`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.totalIncomeCents).toBe(100000);
      expect(res.body.totalExpenseCents).toBe(30000);
      expect(res.body.netCents).toBe(70000);
    });

    it('should return zeros for period with no transactions', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/reports/summary?from=2025-01-01&to=2025-01-31`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.totalIncomeCents).toBe(0);
      expect(res.body.totalExpenseCents).toBe(0);
    });

    it('should return 403 for non-member workspace', async () => {
      await request(app.getHttpServer())
        .get('/workspaces/nonexistent/reports/summary?from=2026-04-01&to=2026-04-30')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });
  });

  describe('GET /workspaces/:id/reports/by-category', () => {
    it('should return expense breakdown by category', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/reports/by-category?from=2026-04-01&to=2026-04-30&type=EXPENSE`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.type).toBe('EXPENSE');
      expect(res.body.totalCents).toBe(30000);
      expect(res.body.items).toHaveLength(1);
      expect(res.body.items[0].totalCents).toBe(30000);
      expect(res.body.items[0].percentage).toBe(100);
    });

    it('should return income breakdown', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/reports/by-category?from=2026-04-01&to=2026-04-30&type=INCOME`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.totalCents).toBe(100000);
    });
  });

  describe('GET /workspaces/:id/reports/balance-trend', () => {
    it('should return daily balance snapshots', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/reports/balance-trend?from=2026-04-01&to=2026-04-30`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      if (res.body.length > 0) {
        expect(res.body[0].date).toBeDefined();
        expect(typeof res.body[0].totalBalanceCents).toBe('number');
      }
    });
  });
});
