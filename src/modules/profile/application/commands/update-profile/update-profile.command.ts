export class UpdateProfileCommand {
  constructor(
    public readonly userId: string,
    public readonly name?: string,
    public readonly avatarColor?: string | null,
  ) {}
}
