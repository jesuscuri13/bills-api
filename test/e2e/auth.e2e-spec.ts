import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Auth Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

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
    // Limpiar BD antes de cada test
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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
          name: 'John Doe',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.email).toBe('user@example.com');
      expect(response.body.name).toBe('John Doe');
    });

    it('should always return 201 even when email already exists (contract: resend OTP, no info leak)', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
          name: 'John Doe',
        });

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'AnotherPassword123',
          name: 'Jane Doe',
        });

      // Per CLAUDE.md: register ALWAYS returns 201 — never 409 — to avoid leaking
      // whether an email is registered. Backend resends OTP on the existing account.
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('email', 'user@example.com');
    });

    it('should validate password length', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'short',
          name: 'John Doe',
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
          name: 'John Doe',
        });
    });

    it('should login with correct credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
        });

      // POST returns 201 by NestJS default; CLAUDE.md documents login as 201 SessionDto
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.userId).toBeDefined();
    });

    it('should not login with wrong password', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'user@example.com',
          password: 'WrongPassword',
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /auth/me', () => {
    it('should get current user with valid token', async () => {
      // Register user
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
          name: 'John Doe',
        });

      const userId = registerResponse.body.id;

      // Login
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'user@example.com',
          password: 'SecurePassword123',
        });

      const accessToken = loginResponse.body.accessToken;

      // Get current user
      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(userId);
      expect(response.body.email).toBe('user@example.com');
    });

    it('should reject without token', async () => {
      const response = await request(app.getHttpServer()).get('/auth/me');

      expect(response.status).toBe(401);
    });
  });
});
