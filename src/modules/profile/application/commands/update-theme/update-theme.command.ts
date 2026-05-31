export class UpdateThemeCommand {
  constructor(
    public readonly userId: string,
    public readonly theme: string,
  ) {}
}
