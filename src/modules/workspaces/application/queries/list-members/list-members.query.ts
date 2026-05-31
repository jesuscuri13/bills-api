export class ListMembersQuery {
  constructor(
    public readonly workspaceId: string,
    public readonly requesterId: string,
  ) {}
}
