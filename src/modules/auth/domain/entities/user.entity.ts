import { Email } from '../value-objects/email.value-object';
import { Password } from '../value-objects/password.value-object';

export class User {
  id!: string;
  email!: Email;
  passwordHash!: string | null;
  name!: string;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  isActive!: boolean;
  theme!: string;
  otpHash?: string | null;
  otpExpiresAt?: Date | null;
  totpSecret?: string | null;
  isTotpEnabled!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;

  static async create(id: string, email: string, name: string, password?: string): Promise<User> {
    const user = new User();
    user.id = id;
    user.email = new Email(email);
    user.passwordHash = password ? (await Password.create(password)).getHash() : null;
    user.name = name;
    user.isActive = true;
    user.theme = 'DARK';
    user.isTotpEnabled = false;
    user.createdAt = new Date();
    user.updatedAt = new Date();
    return user;
  }

  static createFromPersistence(props: {
    id: string;
    email: string;
    passwordHash: string | null;
    name: string;
    avatarUrl?: string | null;
    avatarColor?: string | null;
    isActive: boolean;
    theme?: string;
    otpHash?: string | null;
    otpExpiresAt?: Date | null;
    totpSecret?: string | null;
    isTotpEnabled: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date | null;
  }): User {
    const user = new User();
    user.id = props.id;
    user.email = new Email(props.email);
    user.passwordHash = props.passwordHash;
    user.name = props.name;
    user.avatarUrl = props.avatarUrl;
    user.avatarColor = props.avatarColor;
    user.isActive = props.isActive;
    user.theme = props.theme ?? 'DARK';
    user.otpHash = props.otpHash;
    user.otpExpiresAt = props.otpExpiresAt;
    user.totpSecret = props.totpSecret;
    user.isTotpEnabled = props.isTotpEnabled;
    user.createdAt = props.createdAt;
    user.updatedAt = props.updatedAt;
    user.deletedAt = props.deletedAt;
    return user;
  }

  async verifyPassword(plainPassword: string): Promise<boolean> {
    if (!this.passwordHash) return false;
    const password = Password.createFromHash(this.passwordHash);
    return password.compareWith(plainPassword);
  }

  hasPassword(): boolean {
    return !!this.passwordHash;
  }

  getEmail(): string { return this.email.getValue(); }
  isDeleted(): boolean { return !!this.deletedAt; }

  deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  updateProfile(options: { name?: string; avatarColor?: string | null }): void {
    if (options.name !== undefined) this.name = options.name;
    if ('avatarColor' in options) this.avatarColor = options.avatarColor;
    this.updatedAt = new Date();
  }

  updateTheme(theme: string): void {
    this.theme = theme;
    this.updatedAt = new Date();
  }

  async changePassword(newPassword: string): Promise<void> {
    this.passwordHash = (await Password.create(newPassword)).getHash();
    this.updatedAt = new Date();
  }
}
