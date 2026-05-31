export class InvalidWorkspaceRoleException extends Error {
  constructor(role: string) {
    super(`Invalid workspace role: ${role}`);
    this.name = 'InvalidWorkspaceRoleException';
  }
}
