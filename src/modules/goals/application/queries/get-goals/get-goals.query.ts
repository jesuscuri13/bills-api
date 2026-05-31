export class GetGoalsQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
  ) {}
}
