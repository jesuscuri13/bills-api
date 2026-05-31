import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Export Module (E2E)', () => {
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
      update: { canExportData: true },
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 1, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: true, canUseRecurring: false,
        canInviteMembers: false, canViewReports: false, canManageContacts: false,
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

    const acct = await request(app.getHttpServer()).post(`/workspaces/${workspaceId}/accounts`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Caja', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });
    accountId = acct.body.id;

    await request(app.getHttpServer()).post(`/workspaces/${workspaceId}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        accountId, type: 'INCOME', amountCents: 50000,
        description: 'Venta', date: '2026-04-10',
      });

    await request(app.getHttpServer()).post(`/workspaces/${workspaceId}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        accountId, type: 'EXPENSE', amountCents: 10000,
        description: 'Café', date: '2026-04-20',
      });
  });

  afterAll(async () => { await app.close(); });

  describe('GET /workspaces/:id/export/transactions', () => {
    it('should return CSV with header and data rows', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/export/transactions?from=2026-04-01&to=2026-04-30`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.headers['content-type']).toMatch(/text\/csv/);
      const lines = res.text.trim().split('\n');
      expect(lines[0]).toContain('fecha');
      expect(lines).toHaveLength(3); // header + 2 transactions
      expect(lines[1]).toContain('INCOME');
      expect(lines[2]).toContain('EXPENSE');
    });

    it('should return only header for empty period', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/export/transactions?from=2025-01-01&to=2025-01-31`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const lines = res.text.trim().split('\n');
      expect(lines).toHaveLength(1);
    });

    it('should return 403 for non-member workspace', async () => {
      await request(app.getHttpServer())
        .get('/workspaces/nonexistent/export/transactions?from=2026-04-01&to=2026-04-30')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });
  });
});
