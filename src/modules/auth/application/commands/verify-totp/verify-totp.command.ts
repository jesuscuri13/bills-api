export class VerifyTotpCommand {
  constructor(
    public readonly tempToken: string,
    public readonly code: string,
  ) {}
}
