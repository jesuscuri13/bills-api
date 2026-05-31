import type { Contact } from '@modules/contacts/domain';
import { ContactDto } from '../dto';

export function toContactDto(contact: Contact): ContactDto {
  const dto = new ContactDto();
  dto.id = contact.id;
  dto.workspaceId = contact.workspaceId;
  dto.name = contact.name;
  dto.notes = contact.notes;
  dto.openingDebtCents = contact.openingDebtCents ?? null;
  dto.currentBalanceCents = contact.currentBalanceCents + (contact.openingDebtCents ?? 0);
  dto.createdAt = contact.createdAt;
  dto.updatedAt = contact.updatedAt;
  return dto;
}
