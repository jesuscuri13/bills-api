import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Workspaces Module (E2E)', () => {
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
  });

  beforeEach(async () => {
    // Limpiar datos
    await prisma.paymentTransaction.deleteMany({});
    await prisma.paymentMethod.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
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

    // Register and login user
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'workspaceuser@example.com',
        password: 'SecurePassword123',
        name: 'Workspace User',
      });

    userId = registerResponse.body.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'workspaceuser@example.com',
        password: 'SecurePassword123',
      });

    accessToken = loginResponse.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /workspaces', () => {
    it('should reject creation when limit reached (FREE plan = 1 workspace)', async () => {
      // User already has one workspace from onboarding
      const response = await request(app.getHttpServer())
        .post('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Another Workspace',
          currency: 'USD',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Maximum number of workspaces');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post('/workspaces')
        .send({
          name: 'My Workspace',
        })
        .expect(401);
    });
  });

  describe('GET /workspaces', () => {
    it('should list user workspaces', async () => {
      // Create a workspace first
      await request(app.getHttpServer())
        .post('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Workspace 1',
          currency: 'USD',
        });

      const response = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .get('/workspaces')
        .expect(401);
    });
  });

  describe('GET /workspaces/:id', () => {
    it('should get workspace by id', async () => {
      // Get the onboarded workspace
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(listResponse.body.length).toBeGreaterThan(0);
      const workspaceId = listResponse.body[0].id;

      const response = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.id).toBe(workspaceId);
      expect(response.body.name).toBe('Mi Workspace');
    });

    it('should include setupCompletedAt: null on fresh workspace', async () => {
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const workspace = listResponse.body[0];
      expect(workspace).toHaveProperty('setupCompletedAt');
      expect(workspace.setupCompletedAt).toBeNull();
    });
  });

  describe('PATCH /workspaces/:id/rename', () => {
    it('should rename workspace', async () => {
      // Get the onboarded workspace
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(listResponse.body.length).toBeGreaterThan(0);
      const workspaceId = listResponse.body[0].id;

      const response = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/rename`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Updated Name',
        })
        .expect(200);

      expect(response.body.name).toBe('Updated Name');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .patch(`/workspaces/test-id/rename`)
        .send({
          name: 'Updated Name',
        })
        .expect(401);
    });
  });

  describe('POST /workspaces/:id/setup-complete', () => {
    it('should set setupCompletedAt to a date and return updated workspace', async () => {
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const workspaceId = listResponse.body[0].id;
      expect(listResponse.body[0].setupCompletedAt).toBeNull();

      const response = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/setup-complete`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(201);

      expect(response.body.id).toBe(workspaceId);
      expect(response.body.setupCompletedAt).not.toBeNull();
      expect(new Date(response.body.setupCompletedAt).getTime()).toBeGreaterThan(0);
    });

    it('should persist setupCompletedAt across GET requests', async () => {
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`);

      const workspaceId = listResponse.body[0].id;

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/setup-complete`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(201);

      const after = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(after.body.setupCompletedAt).not.toBeNull();
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/any-id/setup-complete`)
        .expect(401);
    });

    it('should reject non-member with 403', async () => {
      const listResponse = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${accessToken}`);

      const workspaceId = listResponse.body[0].id;

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'outsider@example.com', password: 'Password123', name: 'Outsider' });

      const otherLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'outsider@example.com', password: 'Password123' });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/setup-complete`)
        .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
        .expect(403);
    });
  });
});
