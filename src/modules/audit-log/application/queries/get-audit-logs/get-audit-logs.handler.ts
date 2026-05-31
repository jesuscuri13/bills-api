import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import { GetAuditLogsQuery } from './get-audit-logs.query';
import type { AuditLogDto } from '../../dto';

@QueryHandler(GetAuditLogsQuery)
export class GetAuditLogsHandler implements IQueryHandler<GetAuditLogsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetAuditLogsQuery): Promise<AuditLogDto[]> {
    const requester = await this.prisma.user.findUnique({ where: { id: query.requesterId } });
    if (!requester) throw new ForbiddenException();

    // Workspace-scoped: only workspace members can view logs
    if (query.workspaceId) {
      const member = await this.prisma.workspaceMember.findFirst({
        where: { workspaceId: query.workspaceId, userId: query.requesterId, deletedAt: null },
      });
      if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    } else {
      // Global listing: admins only
      if (requester.role !== 'ADMIN') throw new ForbiddenException('Admin only');
    }

    const rows = await this.prisma.auditLog.findMany({
      where: query.workspaceId ? { workspaceId: query.workspaceId } : {},
      orderBy: { createdAt: 'desc' },
      take: query.limit ?? 100,
    });

    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      workspaceId: r.workspaceId,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      metadata: r.metadata as Record<string, unknown> | null,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
