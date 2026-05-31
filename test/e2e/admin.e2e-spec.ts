import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Admin Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;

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
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    await prisma.planConfig.upsert({
      where: { plan: 'FREE' },
      update: { canViewReports: false },
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 1, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: false, canUseRecurring: false,
        canInviteMembers: false, canViewReports: false, canManageContacts: false,
        displayName: 'Plan Gratuito',
      },
    });

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    // Regular user
    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'user@example.com', password: 'Password123', name: 'User' });
    const userLogin = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.com', password: 'Password123' });
    userToken = userLogin.body.accessToken;

    // Admin user (set role=ADMIN directly in DB)
    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'admin@example.com', password: 'Password123', name: 'Admin' });
    await prisma.user.update({
      where: { email: 'admin@example.com' },
      data: { role: 'ADMIN' },
    });
    const adminLogin = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'admin@example.com', password: 'Password123' });
    adminToken = adminLogin.body.accessToken;
  });

  afterAll(async () => { await app.close(); });

  describe('GET /admin/users', () => {
    it('admin can list all users', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
      expect(res.body[0].email).toBeDefined();
    });

    it('should return 403 for non-admin', async () => {
      await request(app.getHttpServer())
        .get('/admin/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('should return 401 without token', async () => {
      await request(app.getHttpServer()).get('/admin/users').expect(401);
    });
  });

  describe('GET /admin/subscriptions', () => {
    it('admin can list subscriptions', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/subscriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].user).toBeDefined();
    });
  });

  describe('GET /admin/plans', () => {
    it('admin can list plans', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/plans')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      const freePlan = res.body.find((p: { plan: string }) => p.plan === 'FREE');
      expect(freePlan).toBeDefined();
    });
  });

  describe('PATCH /admin/plans/:plan', () => {
    it('admin can update a plan config', async () => {
      const res = await request(app.getHttpServer())
        .patch('/admin/plans/FREE')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ canViewReports: true, maxMembersPerWorkspace: 5 })
        .expect(200);

      expect(res.body.canViewReports).toBe(true);
      expect(res.body.maxMembersPerWorkspace).toBe(5);
    });

    it('should return 403 for non-admin', async () => {
      await request(app.getHttpServer())
        .patch('/admin/plans/FREE')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ canViewReports: true })
        .expect(403);
    });
  });
});
