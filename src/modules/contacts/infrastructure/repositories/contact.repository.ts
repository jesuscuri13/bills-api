import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IContactRepository } from '@modules/contacts/domain';
import { Contact } from '@modules/contacts/domain';
import type { Contact as PrismaContact } from '@prisma/client';

@Injectable()
export class ContactRepositoryImpl implements IContactRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(contact: Contact): Promise<Contact> {
    const raw = await this.prisma.contact.create({
      data: {
        id: contact.id,
        workspaceId: contact.workspaceId,
        name: contact.name,
        notes: contact.notes ?? null,
        currentBalance: contact.currentBalanceCents / 100,
      },
    });
    return this.toDomain(raw);
  }

  async update(contact: Contact): Promise<Contact> {
    const raw = await this.prisma.contact.update({
      where: { id: contact.id },
      data: {
        name: contact.name,
        notes: contact.notes ?? null,
        currentBalance: contact.currentBalanceCents / 100,
        openingDebt: contact.openingDebtCents ?? null,
        deletedAt: contact.deletedAt ?? null,
        updatedAt: contact.updatedAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<Contact | null> {
    const raw = await this.prisma.contact.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Contact[]> {
    const rows = await this.prisma.contact.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  private toDomain(raw: PrismaContact): Contact {
    return Contact.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      name: raw.name,
      notes: raw.notes,
      currentBalanceCents: Math.round(Number(raw.currentBalance) * 100),
      openingDebtCents: raw.openingDebt ?? null,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }
}
