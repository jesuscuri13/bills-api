import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import { generateId } from '@common/utils/id-generator';
import type { AuditAction } from '@prisma/client';

interface WriteAuditParams {
  userId: string;
  action: AuditAction;
  workspaceId?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async write(params: WriteAuditParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          id: generateId(),
          userId: params.userId,
          action: params.action,
          workspaceId: params.workspaceId ?? null,
          entityType: params.entityType ?? null,
          entityId: params.entityId ?? null,
          metadata: params.metadata ? JSON.parse(JSON.stringify(params.metadata)) : undefined,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to write audit log: ${(err as Error).message}`);
    }
  }
}
