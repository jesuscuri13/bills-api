import * as bcrypt from 'bcrypt';
import { InvalidArgumentException } from '@common/domain/exceptions/invalid-argument.exception';

export class Password {
  private readonly hash: string;

  private constructor(hash: string) {
    this.hash = hash;
  }

  static async create(plainPassword: string): Promise<Password> {
    if (!this.isValid(plainPassword)) {
      throw new InvalidArgumentException(
        'Password must be at least 8 characters long',
      );
    }
    const hash = await bcrypt.hash(plainPassword, 10);
    return new Password(hash);
  }

  static createFromHash(hash: string): Password {
    return new Password(hash);
  }

  async compareWith(plainPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, this.hash);
  }

  getHash(): string {
    return this.hash;
  }

  private static isValid(password: string): boolean {
    return password.length >= 8;
  }
}
