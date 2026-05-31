import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma/prisma.service';
import { User } from '../../domain/entities/user.entity';
import { IUserRepository } from '../../domain/repositories/user.repository';
import type { User as PrismaUser } from '@prisma/client';

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private prisma: PrismaService) {}

  async save(user: User): Promise<User> {
    const saved = await this.prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.getEmail(),
        passwordHash: user.passwordHash,
        name: user.name,
        avatarUrl: user.avatarUrl ?? null,
        avatarColor: user.avatarColor ?? null,
        isActive: user.isActive,
        theme: user.theme as any,
      },
      update: {
        name: user.name,
        passwordHash: user.passwordHash,
        avatarUrl: user.avatarUrl ?? null,
        avatarColor: user.avatarColor ?? null,
        isActive: user.isActive,
        theme: user.theme as any,
        updatedAt: new Date(),
      },
    });
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<User | null> {
    const raw = await this.prisma.user.findFirst({ where: { id, deletedAt: null } });
    return raw ? this.toDomain(raw) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const raw = await this.prisma.user.findFirst({ where: { email: email.toLowerCase(), deletedAt: null } });
    return raw ? this.toDomain(raw) : null;
  }

  async findDeletedByEmail(email: string): Promise<User | null> {
    const raw = await this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: { not: null } },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async isEmailTaken(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({ where: { email: email.toLowerCase() } });
    return count > 0;
  }

  async prepareEmailForReuse(user: User): Promise<void> {
    const anonymizedEmail = `deleted_${user.id}@deleted.invalid`;
    await this.prisma.$transaction([
      this.prisma.deletedUserAudit.create({
        data: {
          originalUserId: user.id,
          email: user.getEmail(),
          name: user.name,
          deletedAt: user.deletedAt!,
        },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { email: anonymizedEmail },
      }),
    ]);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async setOtp(userId: string, otpHash: string, expiresAt: Date): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { otpHash, otpExpiresAt: expiresAt, updatedAt: new Date() } });
  }

  async clearOtp(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { otpHash: null, otpExpiresAt: null, updatedAt: new Date() } });
  }

  async setTotpSecret(userId: string, secret: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { totpSecret: secret, updatedAt: new Date() } });
  }

  async enableTotp(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { isTotpEnabled: true, updatedAt: new Date() } });
  }

  async disableTotp(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { isTotpEnabled: false, totpSecret: null, updatedAt: new Date() } });
  }

  private toDomain(raw: PrismaUser): User {
    return User.createFromPersistence({
      id: raw.id,
      email: raw.email,
      passwordHash: raw.passwordHash,
      name: raw.name,
      avatarUrl: raw.avatarUrl,
      avatarColor: raw.avatarColor,
      isActive: raw.isActive,
      theme: raw.theme as string,
      otpHash: raw.otpHash,
      otpExpiresAt: raw.otpExpiresAt,
      totpSecret: raw.totpSecret,
      isTotpEnabled: raw.isTotpEnabled,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }
}
