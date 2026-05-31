import type { Contact } from '../entities';

export interface IContactRepository {
  save(contact: Contact): Promise<Contact>;
  update(contact: Contact): Promise<Contact>;
  findById(id: string): Promise<Contact | null>;
  findByWorkspaceId(workspaceId: string): Promise<Contact[]>;
}
