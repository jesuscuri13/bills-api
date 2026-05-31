import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('WorkspaceInvitations Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // Owner
  let ownerToken: string;
  let ownerWorkspaceId: string;

  // Guest
  let guestToken: string;
  let guestEmail: string;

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
    await prisma.loanRecord.deleteMany({});
    await prisma.accountEntry.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.recurringTransaction.deleteMany({});
    await prisma.contact.deleteMany({});
    await prisma.paymentTransaction.deleteMany({});
    await prisma.paymentMethod.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.workspaceInvitation.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    await prisma.planConfig.upsert({
      where: { plan: 'FREE' },
      update: { canInviteMembers: true, maxMembersPerWorkspace: 3 },
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 3, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: false, canUseRecurring: true,
        canInviteMembers: true,
        canViewReports: true, canManageContacts: true,
        displayName: 'Plan Gratuito',
      },
    });

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    // Register owner
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'owner@example.com', password: 'Password123', name: 'Owner' });

    const ownerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'owner@example.com', password: 'Password123' });

    ownerToken = ownerLogin.body.accessToken;

    const workspacesRes = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${ownerToken}`);

    ownerWorkspaceId = workspacesRes.body[0].id;

    // Register guest (the person to be invited)
    guestEmail = 'guest@example.com';
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: guestEmail, password: 'Password123', name: 'Guest' });

    const guestLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: guestEmail, password: 'Password123' });

    guestToken = guestLogin.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST — invite ─────────────────────────────────────────────────────────

  describe('POST /workspaces/:id/invitations', () => {
    it('should create an invitation for a valid email', async () => {
      const res = await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail, role: 'MEMBER' })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.email).toBe(guestEmail);
      expect(res.body.role).toBe('MEMBER');
      expect(res.body.status).toBe('PENDING');
      expect(res.body.expiresAt).toBeDefined();

      const row = await prisma.workspaceInvitation.findFirst({
        where: { workspaceId: ownerWorkspaceId, email: guestEmail },
      });
      expect(row).not.toBeNull();
      expect(row!.token).toHaveLength(64);
    });

    it('should return 403 for non-member workspace', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/nonexistent/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail })
        .expect(403);
    });

    it('should return 403 when MEMBER tries to invite', async () => {
      // First invite guest and accept
      const invRes = await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail, role: 'MEMBER' });

      const token = (await prisma.workspaceInvitation.findFirst({
        where: { id: invRes.body.id },
      }))!.token;

      await request(app.getHttpServer())
        .post(`/invitations/${token}/accept`)
        .set('Authorization', `Bearer ${guestToken}`);

      // Now guest (MEMBER role) tries to invite someone else
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ email: 'another@example.com' })
        .expect(403);
    });

    it('should return 400 when inviting an existing member', async () => {
      // owner is already a member
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: 'owner@example.com' })
        .expect(400);
    });

    it('should return 400 when a pending invitation already exists', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail });

      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail })
        .expect(400);
    });
  });

  // ─── GET — list ────────────────────────────────────────────────────────────

  describe('GET /workspaces/:id/invitations', () => {
    it('should list pending invitations', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail });

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].email).toBe(guestEmail);
      expect(res.body[0].status).toBe('PENDING');
    });

    it('should return 403 for MEMBER role', async () => {
      // Invite and accept guest as MEMBER
      const invRes = await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail, role: 'MEMBER' });

      const token = (await prisma.workspaceInvitation.findFirst({
        where: { id: invRes.body.id },
      }))!.token;

      await request(app.getHttpServer())
        .post(`/invitations/${token}/accept`)
        .set('Authorization', `Bearer ${guestToken}`);

      await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(403);
    });
  });

  // ─── POST :token/accept ────────────────────────────────────────────────────

  describe('POST /invitations/:token/accept', () => {
    it('should accept invitation and add user as workspace member', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail, role: 'MEMBER' });

      const inv = await prisma.workspaceInvitation.findFirst({
        where: { workspaceId: ownerWorkspaceId, email: guestEmail },
      });

      const res = await request(app.getHttpServer())
        .post(`/invitations/${inv!.token}/accept`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);

      expect(res.body.status).toBe('ACCEPTED');

      // Guest is now a member
      const member = await prisma.workspaceMember.findFirst({
        where: { workspaceId: ownerWorkspaceId, userId: res.body.workspaceId ? undefined : undefined },
      });
      // Check via workspace list
      const workspacesRes = await request(app.getHttpServer())
        .get('/workspaces')
        .set('Authorization', `Bearer ${guestToken}`);

      const joined = workspacesRes.body.find((w: { id: string }) => w.id === ownerWorkspaceId);
      expect(joined).toBeDefined();
    });

    it('should return 400 for invalid token', async () => {
      await request(app.getHttpServer())
        .post('/invitations/nonexistent-token/accept')
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(400);
    });

    it('should return 403 when wrong user tries to accept', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail });

      const inv = await prisma.workspaceInvitation.findFirst({
        where: { workspaceId: ownerWorkspaceId, email: guestEmail },
      });

      // Owner tries to accept an invitation sent to guest
      await request(app.getHttpServer())
        .post(`/invitations/${inv!.token}/accept`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(403);
    });
  });

  // ─── POST :token/decline ───────────────────────────────────────────────────

  describe('POST /invitations/:token/decline', () => {
    it('should decline the invitation', async () => {
      await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail });

      const inv = await prisma.workspaceInvitation.findFirst({
        where: { workspaceId: ownerWorkspaceId, email: guestEmail },
      });

      const res = await request(app.getHttpServer())
        .post(`/invitations/${inv!.token}/decline`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);

      expect(res.body.status).toBe('DECLINED');

      // Should not appear in pending list
      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(listRes.body).toHaveLength(0);
    });
  });

  // ─── DELETE — cancel ───────────────────────────────────────────────────────

  describe('DELETE /workspaces/:id/invitations/:invitationId', () => {
    it('should cancel a pending invitation', async () => {
      const invRes = await request(app.getHttpServer())
        .post(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: guestEmail });

      await request(app.getHttpServer())
        .delete(`/workspaces/${ownerWorkspaceId}/invitations/${invRes.body.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(204);

      const listRes = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(listRes.body).toHaveLength(0);
    });

    it('should return 400 for unknown invitation id', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${ownerWorkspaceId}/invitations/nonexistent`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(400);
    });
  });
});
