import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Transactions Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let workspaceId: string;
  let accountId: string; // created in beforeEach (was: onboarding 'Efectivo')

  const TODAY = new Date().toISOString().split('T')[0];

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
        historyMonths: 3, canExportData: false, canUseRecurring: false,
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
      .send({ email: 'txuser@example.com', password: 'Password123', name: 'TX User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'txuser@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`);

    workspaceId = workspacesRes.body[0].id;

    // Create CASH account explicitly (no auto-account from onboarding)
    const accountRes = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/accounts`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Efectivo', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

    accountId = accountRes.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST /workspaces/:workspaceId/transactions ────────────────────────────

  describe('POST — EXPENSE', () => {
    it('should create expense and decrease account balance', async () => {
      // First set account to 50000 cents (S/500)
      await prisma.account.update({
        where: { id: accountId },
        data: { currentBalance: 500 },
      });

      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY,
          description: 'Almuerzo',
          type: 'EXPENSE',
          amountCents: 2500,
          accountId,
        })
        .expect(201);

      expect(res.body.type).toBe('EXPENSE');
      expect(res.body.amountCents).toBe(2500);
      expect(res.body.entries).toHaveLength(1);
      expect(res.body.entries[0].runningBalanceCents).toBe(47500);

      const account = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(account!.currentBalance) * 100)).toBe(47500);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .send({ date: TODAY, description: 'X', type: 'EXPENSE', amountCents: 100, accountId })
        .expect(401);
    });
  });

  describe('POST — INCOME', () => {
    it('should create income and increase account balance', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY,
          description: 'Salario',
          type: 'INCOME',
          amountCents: 300000,
          accountId,
        })
        .expect(201);

      expect(res.body.type).toBe('INCOME');
      expect(res.body.entries[0].runningBalanceCents).toBe(300000);

      const account = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(account!.currentBalance) * 100)).toBe(300000);
    });
  });

  describe('POST — TRANSFER', () => {
    it('should move balance between two accounts', async () => {
      // Create second account
      const secondRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'BCP', type: 'BANK_CHECKING', currencyCode: 'PEN', initialBalanceCents: 0 });

      const toAccountId = secondRes.body.id;

      await prisma.account.update({ where: { id: accountId }, data: { currentBalance: 1000 } });

      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY,
          description: 'Transferencia BCP',
          type: 'TRANSFER',
          amountCents: 20000,
          accountId,
          toAccountId,
        })
        .expect(201);

      expect(res.body.type).toBe('TRANSFER');
      expect(res.body.entries).toHaveLength(2);

      const source = await prisma.account.findUnique({ where: { id: accountId } });
      const dest = await prisma.account.findUnique({ where: { id: toAccountId } });

      expect(Math.round(Number(source!.currentBalance) * 100)).toBe(80000); // 100000 - 20000
      expect(Math.round(Number(dest!.currentBalance) * 100)).toBe(20000);
    });

    it('should require toAccountId', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'X', type: 'TRANSFER', amountCents: 100, accountId })
        .expect(400);
    });
  });

  describe('POST — LOAN_GIVEN', () => {
    it('should decrease account and increase contact balance', async () => {
      await prisma.account.update({ where: { id: accountId }, data: { currentBalance: 500 } });

      const contactRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Juan' });

      const contactId = contactRes.body.id;

      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY,
          description: 'Préstamo a Juan',
          type: 'LOAN_GIVEN',
          amountCents: 10000,
          accountId,
          contactId,
        })
        .expect(201);

      expect(res.body.type).toBe('LOAN_GIVEN');

      const account = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(account!.currentBalance) * 100)).toBe(40000); // 50000 - 10000

      const contact = await prisma.contact.findUnique({ where: { id: contactId } });
      expect(Math.round(Number(contact!.currentBalance) * 100)).toBe(10000); // Juan nos debe
    });
  });

  describe('POST — LOAN_REPAYMENT', () => {
    it('should increase account and decrease contact balance', async () => {
      const contactRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'María' });

      const contactId = contactRes.body.id;

      // Simulate existing debt: María owes us S/100 (currentBalance in DB is Decimal, 100.00 = 10000 cents)
      await prisma.contact.update({
        where: { id: contactId },
        data: { currentBalance: 100 },
      });

      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY,
          description: 'Pago de María',
          type: 'LOAN_REPAYMENT',
          amountCents: 5000,
          accountId,
          contactId,
        })
        .expect(201);

      expect(res.body.type).toBe('LOAN_REPAYMENT');

      const account = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(account!.currentBalance) * 100)).toBe(5000); // 0 + 5000

      const contact = await prisma.contact.findUnique({ where: { id: contactId } });
      expect(Math.round(Number(contact!.currentBalance) * 100)).toBe(5000); // 10000 - 5000
    });
  });

  // ─── GET /workspaces/:workspaceId/transactions ─────────────────────────────

  describe('GET — list', () => {
    it('should list transactions ordered by date desc', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: '2025-01-01', description: 'Antigua', type: 'INCOME', amountCents: 1000, accountId });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: '2025-06-01', description: 'Reciente', type: 'INCOME', amountCents: 2000, accountId });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
      expect(res.body[0].description).toBe('Reciente');
    });

    it('should filter by accountId', async () => {
      const second = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Otro', type: 'CASH', currencyCode: 'PEN', initialBalanceCents: 0 });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'En efectivo', type: 'INCOME', amountCents: 100, accountId });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'En otro', type: 'INCOME', amountCents: 200, accountId: second.body.id });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions?accountId=${accountId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.length).toBe(1);
      expect(res.body[0].description).toBe('En efectivo');
    });

    it('should return 403 for non-member', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'other@example.com', password: 'Password123', name: 'Other' });

      const other = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'other@example.com', password: 'Password123' });

      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${other.body.accessToken}`)
        .expect(403);
    });
  });

  // ─── GET /workspaces/:workspaceId/transactions/:id ─────────────────────────

  describe('GET — single', () => {
    it('should return a single transaction with entries', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Taxi', type: 'EXPENSE', amountCents: 1500, accountId });

      const txId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions/${txId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(txId);
      expect(res.body.description).toBe('Taxi');
      expect(res.body.entries).toHaveLength(1);
    });

    it('should return 400 for unknown transaction', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions/nonexistent`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  // ─── DELETE /workspaces/:workspaceId/transactions/:id ─────────────────────

  describe('DELETE — soft delete with balance reversal', () => {
    it('should reverse expense and restore account balance', async () => {
      await prisma.account.update({ where: { id: accountId }, data: { currentBalance: 500 } });

      const txRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Cena', type: 'EXPENSE', amountCents: 8000, accountId });

      const txId = txRes.body.id;

      // Balance should be 42000 now
      const before = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(before!.currentBalance) * 100)).toBe(42000);

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/${txId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      const after = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(after!.currentBalance) * 100)).toBe(50000); // restored

      // Transaction should not appear in list
      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(listRes.body.find((t: { id: string }) => t.id === txId)).toBeUndefined();
    });

    it('should reverse income and restore account balance', async () => {
      const txRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ date: TODAY, description: 'Bono', type: 'INCOME', amountCents: 50000, accountId });

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/${txRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      const account = await prisma.account.findUnique({ where: { id: accountId } });
      expect(Math.round(Number(account!.currentBalance) * 100)).toBe(0);
    });

    it('should reverse transfer and restore both account balances', async () => {
      // Use fresh accounts with correct initialBalanceCents so the delete reversal fallback is accurate
      const sourceRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'BCP Source', type: 'BANK_CHECKING', currencyCode: 'PEN', initialBalanceCents: 100000 });

      const destRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/accounts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'BCP Dest', type: 'BANK_CHECKING', currencyCode: 'PEN', initialBalanceCents: 0 });

      const txRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/transactions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          date: TODAY, description: 'Trans', type: 'TRANSFER',
          amountCents: 30000, accountId: sourceRes.body.id, toAccountId: destRes.body.id,
        });

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/${txRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      const source = await prisma.account.findUnique({ where: { id: sourceRes.body.id } });
      const dest = await prisma.account.findUnique({ where: { id: destRes.body.id } });

      expect(Math.round(Number(source!.currentBalance) * 100)).toBe(100000); // restored
      expect(Math.round(Number(dest!.currentBalance) * 100)).toBe(0); // restored
    });

    it('should return 400 for unknown transaction', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/transactions/nonexistent`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });
});
