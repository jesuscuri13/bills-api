import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Profile Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;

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
      update: {},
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

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'user@example.com', password: 'Password123', name: 'Test User' });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.com', password: 'Password123' });

    accessToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── GET /profile ──────────────────────────────────────────────────────────

  describe('GET /profile', () => {
    it('should return current user profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBeDefined();
      expect(res.body.email).toBe('user@example.com');
      expect(res.body.name).toBe('Test User');
      expect(res.body.avatarUrl).toBeNull();
      expect(res.body.avatarColor).toBeNull();
    });

    it('should return 401 without token', async () => {
      await request(app.getHttpServer()).get('/profile').expect(401);
    });
  });

  // ─── PATCH /profile ────────────────────────────────────────────────────────

  describe('PATCH /profile', () => {
    it('should update name', async () => {
      const res = await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Nuevo Nombre' })
        .expect(200);

      expect(res.body.name).toBe('Nuevo Nombre');
      expect(res.body.email).toBe('user@example.com');
    });

    it('should update avatarColor with valid hex', async () => {
      const res = await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ avatarColor: '#E91E63' })
        .expect(200);

      expect(res.body.avatarColor).toBe('#E91E63');
    });

    it('should reject invalid hex color', async () => {
      await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ avatarColor: 'not-a-color' })
        .expect(400);
    });

    it('should update name and avatarColor together', async () => {
      const res = await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Combined', avatarColor: '#1ABC9C' })
        .expect(200);

      expect(res.body.name).toBe('Combined');
      expect(res.body.avatarColor).toBe('#1ABC9C');
    });

    it('should not overwrite name when only avatarColor is sent', async () => {
      await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Original Name' });

      const res = await request(app.getHttpServer())
        .patch('/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ avatarColor: '#3498DB' })
        .expect(200);

      expect(res.body.name).toBe('Original Name');
      expect(res.body.avatarColor).toBe('#3498DB');
    });
  });

  // ─── POST /profile/avatar ──────────────────────────────────────────────────

  describe('POST /profile/avatar', () => {
    it('should upload an avatar image and return URL', async () => {
      const fakeImage = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      );

      const res = await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', fakeImage, { filename: 'avatar.png', contentType: 'image/png' })
        .expect(201);

      expect(res.body.avatarUrl).toBeDefined();
      expect(res.body.avatarUrl).toMatch(/\/uploads\/avatars\/.+\.png$/);
    });

    it('should reject non-image files', async () => {
      await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', Buffer.from('hello'), { filename: 'file.txt', contentType: 'text/plain' })
        .expect(400);
    });

    it('should return 400 when no file is provided', async () => {
      await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should replace existing avatar on second upload', async () => {
      const fakeImage = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      );

      const first = await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', fakeImage, { filename: 'first.png', contentType: 'image/png' });

      const second = await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', fakeImage, { filename: 'second.png', contentType: 'image/png' })
        .expect(201);

      expect(second.body.avatarUrl).not.toBe(first.body.avatarUrl);
    });
  });

  // ─── DELETE /profile/avatar ────────────────────────────────────────────────

  describe('DELETE /profile/avatar', () => {
    it('should remove avatar URL', async () => {
      const fakeImage = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      );

      await request(app.getHttpServer())
        .post('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', fakeImage, { filename: 'avatar.png', contentType: 'image/png' });

      const res = await request(app.getHttpServer())
        .delete('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.avatarUrl).toBeNull();
    });

    it('should succeed even when no avatar was set', async () => {
      const res = await request(app.getHttpServer())
        .delete('/profile/avatar')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.avatarUrl).toBeNull();
    });
  });
});
