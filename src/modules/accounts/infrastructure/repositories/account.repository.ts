import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IAccountRepository } from '@modules/accounts/domain';
import { Account } from '@modules/accounts/domain';
import type { Account as PrismaAccount } from '@prisma/client';

@Injectable()
export class AccountRepositoryImpl implements IAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(account: Account): Promise<Account> {
    const raw = await this.prisma.account.create({
      data: {
        id: account.id,
        workspaceId: account.workspaceId,
        name: account.name,
        type: account.getTypeValue() as PrismaAccount['type'],
        currencyCode: account.currencyCode,
        institutionId: account.institutionId ?? null,
        initialBalance: account.initialBalanceCents / 100,
        currentBalance: account.currentBalanceCents / 100,
        creditLimit: account.creditLimitCents != null ? account.creditLimitCents / 100 : null,
        accountNumber: account.accountNumber ?? null,
        color: account.color ?? null,
        icon: account.icon ?? null,
        sortOrder: account.sortOrder,
        isActive: account.isActive,
      },
    });
    return this.toDomain(raw);
  }

  async update(account: Account): Promise<Account> {
    const raw = await this.prisma.account.update({
      where: { id: account.id },
      data: {
        name: account.name,
        currentBalance: account.currentBalanceCents / 100,
        creditLimit: account.creditLimitCents != null ? account.creditLimitCents / 100 : null,
        accountNumber: account.accountNumber ?? null,
        color: account.color ?? null,
        icon: account.icon ?? null,
        sortOrder: account.sortOrder,
        isActive: account.isActive,
        deletedAt: account.deletedAt ?? null,
        updatedAt: account.updatedAt,
      },
    });
    return this.toDomain(raw);
  }

  async findById(id: string): Promise<Account | null> {
    const raw = await this.prisma.account.findFirst({
      where: { id, deletedAt: null },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspaceId(workspaceId: string): Promise<Account[]> {
    const rows = await this.prisma.account.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toDomain(r));
  }

  async countByWorkspaceId(workspaceId: string): Promise<number> {
    return this.prisma.account.count({ where: { workspaceId, deletedAt: null } });
  }

  private toDomain(raw: PrismaAccount): Account {
    return Account.createFromPersistence({
      id: raw.id,
      workspaceId: raw.workspaceId,
      name: raw.name,
      type: raw.type,
      currencyCode: raw.currencyCode,
      institutionId: raw.institutionId,
      // DB stores Decimal(15,2) — convert to integer cents
      initialBalanceCents: Math.round(Number(raw.initialBalance) * 100),
      currentBalanceCents: Math.round(Number(raw.currentBalance) * 100),
      creditLimitCents: raw.creditLimit != null ? Math.round(Number(raw.creditLimit) * 100) : null,
      accountNumber: raw.accountNumber,
      color: raw.color,
      icon: raw.icon,
      sortOrder: raw.sortOrder,
      isActive: raw.isActive,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deletedAt: raw.deletedAt,
    });
  }
}
