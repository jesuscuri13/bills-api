import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Categories Module (E2E)', () => {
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

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'categories@example.com', password: 'Password123', name: 'Cat User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'categories@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`);

    workspaceId = workspacesRes.body[0].id;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST /workspaces/:workspaceId/categories/groups ──────────────────────

  describe('POST /workspaces/:workspaceId/categories/groups', () => {
    it('should create an expense group', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Hogar', isIncome: false, color: '#EF4444' })
        .expect(201);

      expect(res.body.name).toBe('Hogar');
      expect(res.body.isIncome).toBe(false);
      expect(res.body.color).toBe('#EF4444');
      expect(res.body.workspaceId).toBe(workspaceId);
      expect(Array.isArray(res.body.categories)).toBe(true);
    });

    it('should create an income group', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Ingresos', isIncome: true })
        .expect(201);

      expect(res.body.isIncome).toBe(true);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .send({ name: 'Test', isIncome: false })
        .expect(401);
    });

    it('should return 403 for non-member', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'other2@example.com', password: 'Password123', name: 'Other' });

      const otherLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'other2@example.com', password: 'Password123' });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
        .send({ name: 'Hack', isIncome: false })
        .expect(403);
    });
  });

  // ─── GET /workspaces/:workspaceId/categories/groups ───────────────────────

  describe('GET /workspaces/:workspaceId/categories/groups', () => {
    it('should return groups with nested categories', async () => {
      // Create group
      const groupRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Alimentación', isIncome: false });

      const groupId = groupRes.body.id;

      // Create category inside the group
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Supermercado', type: 'EXPENSE', groupId });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);

      const group = res.body.find((g: { id: string }) => g.id === groupId);
      expect(group).toBeDefined();
      expect(group.categories.length).toBe(1);
      expect(group.categories[0].name).toBe('Supermercado');
    });

    it('should include virtual "Sin grupo" entry for ungrouped categories', async () => {
      // Create category without group
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Otro', type: 'EXPENSE' });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const ungrouped = res.body.find((g: { id: string }) => g.id === 'ungrouped');
      expect(ungrouped).toBeDefined();
      expect(ungrouped.categories[0].name).toBe('Otro');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/categories/groups`)
        .expect(401);
    });
  });

  // ─── PATCH /workspaces/:workspaceId/categories/groups/:groupId ────────────

  describe('PATCH /workspaces/:workspaceId/categories/groups/:groupId', () => {
    it('should update group name and color', async () => {
      const groupRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Transporte', isIncome: false });

      const groupId = groupRes.body.id;

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/categories/groups/${groupId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Movilidad', color: '#8B5CF6' })
        .expect(200);

      expect(res.body.name).toBe('Movilidad');
      expect(res.body.color).toBe('#8B5CF6');
    });
  });

  // ─── POST /workspaces/:workspaceId/categories ─────────────────────────────

  describe('POST /workspaces/:workspaceId/categories', () => {
    it('should create an expense category', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Netflix', type: 'EXPENSE', icon: 'tv', color: '#E50914' })
        .expect(201);

      expect(res.body.name).toBe('Netflix');
      expect(res.body.type).toBe('EXPENSE');
      expect(res.body.isSystem).toBe(false);
      expect(res.body.workspaceId).toBe(workspaceId);
    });

    it('should create an income category assigned to a group', async () => {
      const groupRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Trabajo', isIncome: true });

      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Salario', type: 'INCOME', groupId: groupRes.body.id })
        .expect(201);

      expect(res.body.groupId).toBe(groupRes.body.id);
      expect(res.body.type).toBe('INCOME');
    });

    it('should reject invalid category type', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Test', type: 'INVALID_TYPE' })
        .expect(400);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .send({ name: 'Test', type: 'EXPENSE' })
        .expect(401);
    });
  });

  // ─── PATCH /workspaces/:workspaceId/categories/:categoryId ────────────────

  describe('PATCH /workspaces/:workspaceId/categories/:categoryId', () => {
    it('should update category name and icon', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Gasolina', type: 'EXPENSE' });

      const categoryId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Combustible', icon: 'fuel' })
        .expect(200);

      expect(res.body.name).toBe('Combustible');
      expect(res.body.icon).toBe('fuel');
    });

    it('should move category to a different group', async () => {
      const groupRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Servicios', isIncome: false });

      const catRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Internet', type: 'EXPENSE' });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/categories/${catRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Internet', groupId: groupRes.body.id })
        .expect(200);

      expect(res.body.groupId).toBe(groupRes.body.id);
    });
  });

  // ─── DELETE /workspaces/:workspaceId/categories/:categoryId ───────────────

  describe('DELETE /workspaces/:workspaceId/categories/:categoryId', () => {
    it('should archive a user category', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/categories`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Para Eliminar', type: 'EXPENSE' });

      const categoryId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Category should no longer appear in the groups list
      const groupsRes = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/categories/groups`)
        .set('Authorization', `Bearer ${accessToken}`);

      const allCats = groupsRes.body.flatMap((g: { categories: { id: string }[] }) => g.categories);
      expect(allCats.find((c: { id: string }) => c.id === categoryId)).toBeUndefined();
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/categories/any-id`)
        .expect(401);
    });
  });
});
