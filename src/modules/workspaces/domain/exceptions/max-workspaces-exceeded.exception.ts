export class MaxWorkspacesExceededException extends Error {
  constructor(maxWorkspaces: number) {
    super(
      `Maximum number of workspaces (${maxWorkspaces}) exceeded for this plan`,
    );
    this.name = 'MaxWorkspacesExceededException';
  }
}
