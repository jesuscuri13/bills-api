import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Accounts Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let workspaceId: string;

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
        plan: 'FREE',
        monthlyPriceCents: 0,
        yearlyPriceCents: 0,
        maxWorkspaces: 1,
        maxMembersPerWorkspace: 1,
        maxAccountsPerWorkspace: 3,
        historyMonths: 3,
        canExportData: false,
        canUseRecurring: false,
        canInviteMembers: false,
        canViewReports: true,
        canManageContacts: true,
        displayName: 'Plan Gratuito',
      },
    });

    // Ensure PEN currency exists (FK required by accounts)
    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    // Register and login
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'accounts@example.com', password: 'Password123', name: 'Accounts User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'accounts@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`);

    workspaceId = workspacesRes.body[0].id;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST /workspaces/:workspaceId/accounts ────────────────────────────────

  describe('POST /workspaces/:workspaceId/accounts', () => {
    it('should create an account', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'BCP Ahorros',
          type: 'BANK_SAVINGS',
          currencyCode: 'PEN',
          initialBalanceCents: 150000,
          color: '#3B82F6',
          sortOrder: 1,
        })
        .expect(201);

      expect(res.body.name).toBe('BCP Ahorros');
      expect(res.body.type).toBe('BANK_SAVINGS');
      expect(res.body.initialBalanceCents).toBe(150000);
      expect(res.body.currentBalanceCents).toBe(150000);
      expect(res.body.workspaceId).toBe(workspaceId);
      expect(res.body.isActive).toBe(true);
    });

    it('should create a credit card account with limit', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Visa BCP',
          type: 'CREDIT_CARD',
          currencyCode: 'PEN',
          initialBalanceCents: 0,
          creditLimitCents: 500000,
        })
        .expect(201);

      expect(res.body.type).toBe('CREDIT_CARD');
      expect(res.body.creditLimitCents).toBe(500000);
      expect(res.body.availableCreditCents).toBe(500000);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .send({ name: 'Test', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 })
        .expect(401);
    });

    it('should return 403 for non-member', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'other@example.com', password: 'Password123', name: 'Other' });

      const otherLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'other@example.com', password: 'Password123' });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
        .send({ name: 'Hack', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 })
        .expect(403);
    });
  });

  // ─── GET /workspaces/:workspaceId/accounts ─────────────────────────────────

  describe('GET /workspaces/:workspaceId/accounts', () => {
    it('should return empty array on fresh workspace (no auto-account)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(0);
    });

    it('should list created accounts in sortOrder', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Primero', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0, sortOrder: 1 });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Segundo', type: 'BANK_CHECKING', currencyCode: 'PEN', initialBalanceCents: 0, sortOrder: 2 });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.length).toBe(2);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts`)
        .expect(401);
    });
  });

  // ─── GET /workspaces/:workspaceId/accounts/:accountId ─────────────────────

  describe('GET /workspaces/:workspaceId/accounts/:accountId', () => {
    it('should get a single account', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Efectivo', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

      const accountId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts/${accountId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(accountId);
      expect(res.body.name).toBe('Efectivo');
    });

    it('should return 400 for unknown account', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts/nonexistent-id`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  // ─── PATCH /workspaces/:workspaceId/accounts/:accountId ───────────────────

  describe('PATCH /workspaces/:workspaceId/accounts/:accountId', () => {
    it('should update account name and color', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Efectivo', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

      const accountId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/accounts/${accountId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Efectivo Casa', color: '#FF0000' })
        .expect(200);

      expect(res.body.name).toBe('Efectivo Casa');
      expect(res.body.color).toBe('#FF0000');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/accounts/any-id`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });

  // ─── DELETE /workspaces/:workspaceId/accounts/:accountId ──────────────────

  describe('DELETE /workspaces/:workspaceId/accounts/:accountId', () => {
    it('should archive (soft-delete) an account', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Para Archivar', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

      const accountId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/accounts/${accountId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.isActive).toBe(false);

      // Archived account should not appear in list
      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`);

      const ids = listRes.body.map((a: { id: string }) => a.id);
      expect(ids).not.toContain(accountId);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/accounts/any-id`)
        .expect(401);
    });
  });
});
