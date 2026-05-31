export interface AuditLogDto {
  id: string;
  userId: string;
  workspaceId: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
