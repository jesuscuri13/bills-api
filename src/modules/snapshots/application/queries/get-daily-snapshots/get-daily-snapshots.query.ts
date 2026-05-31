export class GetDailySnapshotsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly from: string, // ISO date YYYY-MM-DD
    public readonly to: string,
  ) {}
}
