export class RemovePasskeyCommand {
  constructor(
    public readonly userId: string,
    public readonly passkeyId: string,
  ) {}
}
