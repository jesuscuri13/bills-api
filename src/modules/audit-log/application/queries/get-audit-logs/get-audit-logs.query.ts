export class GetAuditLogsQuery {
  constructor(
    public readonly requesterId: string,
    public readonly workspaceId?: string,
    public readonly limit?: number,
  ) {}
}
