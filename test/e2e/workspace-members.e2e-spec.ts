import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('WorkspaceMembers Module (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let ownerToken: string;
  let ownerWorkspaceId: string;
  let guestToken: string;
  let guestMemberId: string;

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
    await prisma.workspaceInvitation.deleteMany({});
    await prisma.workspaceMember.deleteMany({});
    await prisma.workspace.deleteMany({});
    await prisma.subscription.deleteMany({});
    await prisma.user.deleteMany({});

    await prisma.planConfig.upsert({
      where: { plan: 'FREE' },
      update: { canInviteMembers: true, maxMembersPerWorkspace: 5 },
      create: {
        plan: 'FREE', monthlyPriceCents: 0, yearlyPriceCents: 0,
        maxWorkspaces: 1, maxMembersPerWorkspace: 5, maxAccountsPerWorkspace: 3,
        historyMonths: 3, canExportData: false, canUseRecurring: false,
        canInviteMembers: true, canViewReports: false, canManageContacts: false,
        displayName: 'Plan Gratuito',
      },
    });

    await prisma.currency.upsert({
      where: { code: 'PEN' },
      update: {},
      create: { code: 'PEN', name: 'Sol peruano', symbol: 'S/.', decimalPlaces: 2, isActive: true },
    });

    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'owner@example.com', password: 'Password123', name: 'Owner' });
    const ownerLogin = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'owner@example.com', password: 'Password123' });
    ownerToken = ownerLogin.body.accessToken;
    const ws = await request(app.getHttpServer()).get('/workspaces')
      .set('Authorization', `Bearer ${ownerToken}`);
    ownerWorkspaceId = ws.body[0].id;

    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'guest@example.com', password: 'Password123', name: 'Guest' });
    const guestLogin = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'guest@example.com', password: 'Password123' });
    guestToken = guestLogin.body.accessToken;

    // Invite + accept
    const invRes = await request(app.getHttpServer())
      .post(`/workspaces/${ownerWorkspaceId}/invitations`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'guest@example.com', role: 'MEMBER' });
    const inv = await prisma.workspaceInvitation.findFirst({ where: { id: invRes.body.id } });
    await request(app.getHttpServer())
      .post(`/invitations/${inv!.token}/accept`)
      .set('Authorization', `Bearer ${guestToken}`);

    const members = await prisma.workspaceMember.findMany({ where: { workspaceId: ownerWorkspaceId } });
    guestMemberId = members.find((m) => m.role === 'MEMBER')!.id;
  });

  afterAll(async () => { await app.close(); });

  // ─── GET /workspaces/:id/members ─────────────────────────────────────────

  describe('GET /workspaces/:id/members', () => {
    it('should list all workspace members', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body).toHaveLength(2);
      const roles = res.body.map((m: { role: string }) => m.role);
      expect(roles).toContain('OWNER');
      expect(roles).toContain('MEMBER');
      expect(res.body[0].email).toBeDefined();
      expect(res.body[0].name).toBeDefined();
    });

    it('should return 403 for non-member', async () => {
      await request(app.getHttpServer())
        .get('/workspaces/nonexistent/members')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(403);
    });

    it('guest can also list members', async () => {
      const res = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/members`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(200);
      expect(res.body).toHaveLength(2);
    });
  });

  // ─── PATCH /workspaces/:id/members/:memberId/role ─────────────────────────

  describe('PATCH /workspaces/:id/members/:memberId/role', () => {
    it('owner can change member role', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/workspaces/${ownerWorkspaceId}/members/${guestMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'VIEWER' })
        .expect(200);
      expect(res.body.role).toBe('VIEWER');
    });

    it('should return 403 when non-owner tries to change role', async () => {
      await request(app.getHttpServer())
        .patch(`/workspaces/${ownerWorkspaceId}/members/${guestMemberId}/role`)
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ role: 'ADMIN' })
        .expect(403);
    });

    it('should return 400 when owner tries to change own role', async () => {
      const ownerMember = await prisma.workspaceMember.findFirst({
        where: { workspaceId: ownerWorkspaceId, role: 'OWNER' },
      });
      await request(app.getHttpServer())
        .patch(`/workspaces/${ownerWorkspaceId}/members/${ownerMember!.id}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'MEMBER' })
        .expect(400);
    });

    it('should return 400 for invalid role', async () => {
      await request(app.getHttpServer())
        .patch(`/workspaces/${ownerWorkspaceId}/members/${guestMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'SUPERADMIN' })
        .expect(400);
    });
  });

  // ─── DELETE /workspaces/:id/members/:memberId ─────────────────────────────

  describe('DELETE /workspaces/:id/members/:memberId', () => {
    it('owner can remove a member', async () => {
      await request(app.getHttpServer())
        .delete(`/workspaces/${ownerWorkspaceId}/members/${guestMemberId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(204);

      const res = await request(app.getHttpServer())
        .get(`/workspaces/${ownerWorkspaceId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(res.body).toHaveLength(1);
    });

    it('should return 403 when non-owner tries to remove a member', async () => {
      const ownerMember = await prisma.workspaceMember.findFirst({
        where: { workspaceId: ownerWorkspaceId, role: 'OWNER' },
      });
      await request(app.getHttpServer())
        .delete(`/workspaces/${ownerWorkspaceId}/members/${ownerMember!.id}`)
        .set('Authorization', `Bearer ${guestToken}`)
        .expect(403);
    });

    it('should return 400 when owner tries to remove themselves', async () => {
      const ownerMember = await prisma.workspaceMember.findFirst({
        where: { workspaceId: ownerWorkspaceId, role: 'OWNER' },
      });
      await request(app.getHttpServer())
        .delete(`/workspaces/${ownerWorkspaceId}/members/${ownerMember!.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(400);
    });
  });
});
