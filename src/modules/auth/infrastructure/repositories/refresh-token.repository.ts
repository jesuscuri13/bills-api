import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IRefreshTokenRepository } from '@modules/auth/domain';
import { generateId } from '@common/utils/id-generator';

@Injectable()
export class RefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, token: string, expiresAt: Date): Promise<void> {
    await this.prisma.refreshToken.create({
      data: { id: generateId(), userId, token, expiresAt },
    });
  }

  async findByToken(token: string): Promise<{ id: string; userId: string; expiresAt: Date } | null> {
    const raw = await this.prisma.refreshToken.findUnique({ where: { token } });
    if (!raw) return null;
    return { id: raw.id, userId: raw.userId, expiresAt: raw.expiresAt };
  }

  async deleteByToken(token: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { token } });
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }
}
