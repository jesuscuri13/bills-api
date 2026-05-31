import type { Account } from '../entities';

export interface IAccountRepository {
  save(account: Account): Promise<Account>;
  update(account: Account): Promise<Account>;
  findById(id: string): Promise<Account | null>;
  findByWorkspaceId(workspaceId: string): Promise<Account[]>;
  countByWorkspaceId(workspaceId: string): Promise<number>;
}
