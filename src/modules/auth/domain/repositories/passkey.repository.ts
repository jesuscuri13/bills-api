export interface PasskeyRecord {
  id: string;
  userId: string;
  credentialId: string;
  publicKey: Buffer;
  counter: bigint;
  deviceType: string;
  backedUp: boolean;
  transports: string | null;
  name: string | null;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface IPasskeyRepository {
  save(record: Omit<PasskeyRecord, 'createdAt' | 'lastUsedAt'>): Promise<PasskeyRecord>;
  findByCredentialId(credentialId: string): Promise<PasskeyRecord | null>;
  findByUserId(userId: string): Promise<PasskeyRecord[]>;
  updateCounter(id: string, counter: bigint, lastUsedAt: Date): Promise<void>;
  delete(id: string, userId: string): Promise<void>;
}

export interface IWebAuthnChallengeRepository {
  save(userId: string | null, challenge: string, type: 'registration' | 'authentication', expiresAt: Date): Promise<void>;
  findAndDelete(challenge: string): Promise<{ userId: string | null; type: string } | null>;
  deleteExpired(): Promise<void>;
}
