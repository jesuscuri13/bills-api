import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IPasskeyRepository, IWebAuthnChallengeRepository, PasskeyRecord } from '@modules/auth/domain';
import { generateId } from '@common/utils/id-generator';

@Injectable()
export class PasskeyRepository implements IPasskeyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(record: Omit<PasskeyRecord, 'createdAt' | 'lastUsedAt'>): Promise<PasskeyRecord> {
    const raw = await this.prisma.passkeyCredential.create({
      data: {
        id: record.id,
        userId: record.userId,
        credentialId: record.credentialId,
        publicKey: new Uint8Array(record.publicKey),
        counter: record.counter,
        deviceType: record.deviceType,
        backedUp: record.backedUp,
        transports: record.transports,
        name: record.name,
      },
    });
    return this.toDomain(raw);
  }

  async findByCredentialId(credentialId: string): Promise<PasskeyRecord | null> {
    const raw = await this.prisma.passkeyCredential.findFirst({
      where: { credentialId, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByUserId(userId: string): Promise<PasskeyRecord[]> {
    const rows = await this.prisma.passkeyCredential.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async updateCounter(id: string, counter: bigint, lastUsedAt: Date): Promise<void> {
    await this.prisma.passkeyCredential.update({
      where: { id },
      data: { counter, lastUsedAt },
    });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.passkeyCredential.updateMany({
      where: { id, userId },
      data: { deletedAt: new Date() },
    });
  }

  private toDomain(raw: any): PasskeyRecord {
    return {
      id: raw.id,
      userId: raw.userId,
      credentialId: raw.credentialId,
      publicKey: Buffer.from(raw.publicKey),
      counter: raw.counter,
      deviceType: raw.deviceType,
      backedUp: raw.backedUp,
      transports: raw.transports,
      name: raw.name,
      createdAt: raw.createdAt,
      lastUsedAt: raw.lastUsedAt,
    };
  }
}

@Injectable()
export class WebAuthnChallengeRepository implements IWebAuthnChallengeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(userId: string | null, challenge: string, type: 'registration' | 'authentication', expiresAt: Date): Promise<void> {
    await this.prisma.webAuthnChallenge.create({
      data: { id: generateId(), userId, challenge, type, expiresAt },
    });
  }

  async findAndDelete(challenge: string): Promise<{ userId: string | null; type: string } | null> {
    const raw = await this.prisma.webAuthnChallenge.findUnique({ where: { challenge } });
    if (!raw) return null;
    await this.prisma.webAuthnChallenge.delete({ where: { challenge } });
    if (raw.expiresAt < new Date()) return null;
    return { userId: raw.userId, type: raw.type };
  }

  async deleteExpired(): Promise<void> {
    await this.prisma.webAuthnChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }
}
