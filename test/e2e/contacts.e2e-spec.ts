import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Contacts Module (E2E)', () => {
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
      .send({ email: 'contacts@example.com', password: 'Password123', name: 'Contacts User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'contacts@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`);

    workspaceId = workspacesRes.body[0].id;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST /workspaces/:workspaceId/contacts ────────────────────────────────

  describe('POST /workspaces/:workspaceId/contacts', () => {
    it('should create a contact', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Juan Pérez' })
        .expect(201);

      expect(res.body.name).toBe('Juan Pérez');
      expect(res.body.workspaceId).toBe(workspaceId);
      expect(res.body.currentBalanceCents).toBe(0);
      expect(res.body.notes).toBeNull();
    });

    it('should create a contact with notes', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'María García', notes: 'Préstamo de enero' })
        .expect(201);

      expect(res.body.notes).toBe('Préstamo de enero');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .send({ name: 'Test' })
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
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${otherLogin.body.accessToken}`)
        .send({ name: 'Hack' })
        .expect(403);
    });
  });

  // ─── GET /workspaces/:workspaceId/contacts ─────────────────────────────────

  describe('GET /workspaces/:workspaceId/contacts', () => {
    it('should list contacts ordered by name', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Zara López' });

      await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Ana Torres' });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
      expect(res.body[0].name).toBe('Ana Torres');
      expect(res.body[1].name).toBe('Zara López');
    });

    it('should return empty array when no contacts', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts`)
        .expect(401);
    });
  });

  // ─── GET /workspaces/:workspaceId/contacts/:contactId ─────────────────────

  describe('GET /workspaces/:workspaceId/contacts/:contactId', () => {
    it('should get a single contact', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Carlos Ruiz', notes: 'Compañero de trabajo' });

      const contactId = createRes.body.id;

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts/${contactId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(contactId);
      expect(res.body.name).toBe('Carlos Ruiz');
      expect(res.body.notes).toBe('Compañero de trabajo');
    });

    it('should return 400 for unknown contact', async () => {
      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts/nonexistent-id`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  // ─── PATCH /workspaces/:workspaceId/contacts/:contactId ───────────────────

  describe('PATCH /workspaces/:workspaceId/contacts/:contactId', () => {
    it('should update contact name', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Pedro' });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/contacts/${createRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Pedro Alonso' })
        .expect(200);

      expect(res.body.name).toBe('Pedro Alonso');
    });

    it('should update notes', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Laura' });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/contacts/${createRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Laura', notes: 'Me debe S/. 200' })
        .expect(200);

      expect(res.body.notes).toBe('Me debe S/. 200');
    });

    it('should clear notes when set to null', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Miguel', notes: 'Nota existente' });

      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/contacts/${createRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Miguel', notes: null })
        .expect(200);

      expect(res.body.notes).toBeNull();
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .patch(`/workspaces/${workspaceId}/contacts/any-id`)
        .send({ name: 'Test' })
        .expect(401);
    });
  });

  // ─── DELETE /workspaces/:workspaceId/contacts/:contactId ──────────────────

  describe('DELETE /workspaces/:workspaceId/contacts/:contactId', () => {
    it('should archive (soft-delete) a contact', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Para Archivar' });

      const contactId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/contacts/${contactId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Archived contact should not appear in list
      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`);

      const ids = listRes.body.map((c: { id: string }) => c.id);
      expect(ids).not.toContain(contactId);
    });

    it('should return 400 when trying to get archived contact', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/workspaces/${workspaceId}/contacts`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Archivado' });

      const contactId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/contacts/${contactId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      await request(app.getHttpServer())
        .get(`/workspaces/${workspaceId}/contacts/${contactId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${workspaceId}/contacts/any-id`)
        .expect(401);
    });
  });
});
