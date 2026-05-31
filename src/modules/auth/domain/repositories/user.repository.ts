import { User } from '../entities/user.entity';

export interface IUserRepository {
  save(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findDeletedByEmail(email: string): Promise<User | null>;
  isEmailTaken(email: string): Promise<boolean>;
  prepareEmailForReuse(user: User): Promise<void>;
  delete(id: string): Promise<void>;
  setOtp(userId: string, otpHash: string, expiresAt: Date): Promise<void>;
  clearOtp(userId: string): Promise<void>;
  setTotpSecret(userId: string, secret: string): Promise<void>;
  enableTotp(userId: string): Promise<void>;
  disableTotp(userId: string): Promise<void>;
}
