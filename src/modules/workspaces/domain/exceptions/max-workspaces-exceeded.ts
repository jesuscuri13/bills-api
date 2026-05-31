import { InvalidArgumentException } from '@common/domain/exceptions';

export class MaxWorkspacesExceededException extends InvalidArgumentException {
  constructor(maxWorkspaces: number) {
    super(
      `You have reached the maximum number of workspaces (${maxWorkspaces}). Upgrade your plan to create more.`,
    );
  }
}
