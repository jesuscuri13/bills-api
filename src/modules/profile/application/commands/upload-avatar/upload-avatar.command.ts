export class UploadAvatarCommand {
  constructor(
    public readonly userId: string,
    public readonly buffer: Buffer,
    public readonly filename: string,
    public readonly mimetype: string,
  ) {}
}
