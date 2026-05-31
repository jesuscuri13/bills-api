import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '@common/infrastructure/prisma';

describe('Profile Password (E2E)', () => {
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
    // Full cleanup in FK-respecting order — other test files may have left data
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

    await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'user@example.com', password: 'Password123', name: 'Test' });
    const login = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.com', password: 'Password123' });
    accessToken = login.body.accessToken;
  });

  afterAll(async () => { await app.close(); });

  describe('PATCH /profile/password', () => {
    it('should change password successfully', async () => {
      await request(app.getHttpServer())
        .patch('/profile/password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' })
        .expect(204);

      // New password works
      const login = await request(app.getHttpServer()).post('/auth/login')
        .send({ email: 'user@example.com', password: 'NewPassword456' });
      expect(login.body.accessToken).toBeDefined();
    });

    it('should return 401 with wrong current password', async () => {
      await request(app.getHttpServer())
        .patch('/profile/password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ currentPassword: 'WrongPassword', newPassword: 'NewPassword456' })
        .expect(401);
    });

    it('should return 400 when newPassword is too short', async () => {
      await request(app.getHttpServer())
        .patch('/profile/password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ currentPassword: 'Password123', newPassword: 'short' })
        .expect(400);
    });

    it('old password should not work after change', async () => {
      await request(app.getHttpServer())
        .patch('/profile/password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' });

      const login = await request(app.getHttpServer()).post('/auth/login')
        .send({ email: 'user@example.com', password: 'Password123' });
      expect(login.status).toBe(401);
    });
  });
});
