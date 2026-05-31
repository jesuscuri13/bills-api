export class RegisterPasskeyFinishCommand {
  constructor(
    public readonly userId: string,
    public readonly response: unknown,
    public readonly name?: string,
  ) {}
}
