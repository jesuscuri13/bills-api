import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Subscriptions Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Seed plans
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

    await prisma.planConfig.upsert({
      where: { plan: 'PRO' },
      update: {},
      create: {
        plan: 'PRO',
        monthlyPriceCents: 9900,
        yearlyPriceCents: 99900,
        maxWorkspaces: -1,
        maxMembersPerWorkspace: -1,
        maxAccountsPerWorkspace: -1,
        historyMonths: -1,
        canExportData: true,
        canUseRecurring: true,
        canInviteMembers: true,
        canViewReports: true,
        canManageContacts: true,
        displayName: 'Plan Pro',
      },
    });
  });

  beforeEach(async () => {
    // Full cleanup in FK-respecting order
    await prisma.auditLog.deleteMany({});
    await prisma.dailySnapshot.deleteMany({});
    await prisma.accountBalance.deleteMany({});
    await prisma.loanRecord.deleteMany({});
    await prisma.accountEntry.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.recurringTransaction.deleteMany({});
    await prisma.milestone.deleteMany({});
    await prisma.contact.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.categoryGroup.deleteMany({});
    await prisma.workspaceInvitation.deleteMany({});
    await prisma.paymentTransaction.deleteMany({});
    await prisma.paymentMethod.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.refreshToken.deleteMany({});
    await prisma.passkeyCredential.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    // Ensure planConfig exists for onboarding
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

    await prisma.planConfig.upsert({
      where: { plan: 'PRO' },
      update: {},
      create: {
        plan: 'PRO',
        monthlyPriceCents: 9900,
        yearlyPriceCents: 99900,
        maxWorkspaces: -1,
        maxMembersPerWorkspace: -1,
        maxAccountsPerWorkspace: -1,
        historyMonths: -1,
        canExportData: true,
        canUseRecurring: true,
        canInviteMembers: true,
        canViewReports: true,
        canManageContacts: true,
        displayName: 'Plan Pro',
      },
    });

    // Register and login user
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'subscriptionuser@example.com',
        password: 'SecurePassword123',
        name: 'Sub User',
      });

    userId = registerResponse.body.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'subscriptionuser@example.com',
        password: 'SecurePassword123',
      });

    accessToken = loginResponse.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /subscriptions/plans', () => {
    it('should list available plans', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/plans')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      const planNames = response.body.map((p: any) => p.plan);
      expect(planNames).toContain('FREE');
      expect(planNames).toContain('PRO');
    });
  });

  describe('GET /subscriptions/me', () => {
    it('should get current user subscription', async () => {
      const response = await request(app.getHttpServer())
        .get('/subscriptions/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.userId).toBe(userId);
      expect(response.body.plan).toBe('FREE');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .get('/subscriptions/me')
        .expect(401);
    });
  });

  describe('POST /subscriptions/request-upgrade', () => {
    it('should request subscription upgrade', async () => {
      const response = await request(app.getHttpServer())
        .post('/subscriptions/request-upgrade')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ planId: 'PRO' })
        .expect(201);

      expect(response.body).toHaveProperty('transactionId');
      expect(response.body.status).toBe('PENDING_REVIEW');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post('/subscriptions/request-upgrade')
        .send({ planId: 'PRO' })
        .expect(401);
    });
  });
});
