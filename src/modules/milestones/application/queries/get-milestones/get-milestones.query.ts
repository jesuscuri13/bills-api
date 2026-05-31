export class GetMilestonesQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
