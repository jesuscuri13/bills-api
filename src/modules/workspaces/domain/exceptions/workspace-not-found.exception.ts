export class WorkspaceNotFoundException extends Error {
  constructor(workspaceId: string) {
    super(`Workspace with id ${workspaceId} not found`);
    this.name = 'WorkspaceNotFoundException';
  }
}
