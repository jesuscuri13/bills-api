import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('RecurringTransactions Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let workspaceId: string;
  let accountId: string;

  const TODAY = new Date().toISOString().split('T')[0];
  const NEXT_MONTH = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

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
      update: { canUseRecurring: true },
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
      .send({ email: 'recuser@example.com', password: 'Password123', name: 'Rec User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'recuser@example.com', password: 'Password123' });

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

  // ─── POST ─────────────────────────────────────────────────────────────────

  describe('POST /workspaces/:id/recurring', () => {
    it('should create a recurring EXPENSE transaction', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          description: 'Netflix mensual',
          type: 'EXPENSE',
          amountCents: 3900,
          accountId,
          frequency: 'MONTHLY',
          interval: 1,
          startDate: TODAY,
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.description).toBe('Netflix mensual');
      expect(res.body.type).toBe('EXPENSE');
      expect(res.body.amountCents).toBe(3900);
      expect(res.body.frequency).toBe('MONTHLY');
      expect(res.body.interval).toBe(1);
      expect(res.body.isActive).toBe(true);
      expect(res.body.nextRunAt).toBe(TODAY);

      const row = await prisma.recurringTransaction.findUnique({ where: { id: res.body.id } });
      expect(row).not.toBeNull();
      expect(Math.round(Number(row!.amount) * 100)).toBe(3900);
    });

    it('should create a recurring INCOME with endDate', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          description: 'Alquiler local',
          type: 'INCOME',
          amountCents: 150000,
          accountId,
          frequency: 'MONTHLY',
          interval: 1,
          startDate: TODAY,
          endDate: NEXT_MONTH,
        })
        .expect(201);

      expect(res.body.endDate).toBe(NEXT_MONTH);
    });

    it('should return 403 for non-member workspace', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/nonexistent/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          description: 'X', type: 'EXPENSE', amountCents: 100,
          accountId, frequency: 'MONTHLY', interval: 1, startDate: TODAY,
        })
        .expect(403);
    });
  });

  // ─── GET list ─────────────────────────────────────────────────────────────

  describe('GET /workspaces/:id/recurring', () => {
    it('should list recurring transactions', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'R1', type: 'EXPENSE', amountCents: 1000, accountId, frequency: 'MONTHLY', interval: 1, startDate: TODAY });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'R2', type: 'INCOME', amountCents: 2000, accountId, frequency: 'WEEKLY', interval: 1, startDate: TODAY });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveLength(2);
      expect(res.body[0].description).toBe('R1');
      expect(res.body[1].description).toBe('R2');
    });
  });

  // ─── GET single ───────────────────────────────────────────────────────────

  describe('GET /workspaces/:id/recurring/:recurringId', () => {
    it('should return a single recurring transaction', async () => {
      const created = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'Solo', type: 'EXPENSE', amountCents: 500, accountId, frequency: 'DAILY', interval: 1, startDate: TODAY });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/recurring/${created.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(created.body.id);
      expect(res.body.amountCents).toBe(500);
    });

    it('should return 400 for unknown recurring id', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/recurring/nonexistent`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  // ─── PATCH ────────────────────────────────────────────────────────────────

  describe('PATCH /workspaces/:id/recurring/:recurringId', () => {
    it('should update description and amount', async () => {
      const created = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'Antes', type: 'EXPENSE', amountCents: 1000, accountId, frequency: 'MONTHLY', interval: 1, startDate: TODAY });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/recurring/${created.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'Después', amountCents: 2000 })
        .expect(200);

      expect(res.body.description).toBe('Después');
      expect(res.body.amountCents).toBe(2000);
    });

    it('should deactivate a recurring transaction', async () => {
      const created = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'Activo', type: 'EXPENSE', amountCents: 500, accountId, frequency: 'MONTHLY', interval: 1, startDate: TODAY });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/recurring/${created.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(res.body.isActive).toBe(false);
    });
  });

  // ─── DELETE ───────────────────────────────────────────────────────────────

  describe('DELETE /workspaces/:id/recurring/:recurringId', () => {
    it('should soft-delete a recurring transaction', async () => {
      const created = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ description: 'Para borrar', type: 'EXPENSE', amountCents: 999, accountId, frequency: 'MONTHLY', interval: 1, startDate: TODAY });

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/recurring/${created.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      // Should not appear in list
      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/recurring`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(listRes.body.find((r: { id: string }) => r.id === created.body.id)).toBeUndefined();

      // DB: deletedAt is set
      const row = await prisma.recurringTransaction.findUnique({ where: { id: created.body.id } });
      expect(row!.deletedAt).not.toBeNull();
    });

    it('should return 400 for unknown id', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/recurring/nonexistent`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });
});
