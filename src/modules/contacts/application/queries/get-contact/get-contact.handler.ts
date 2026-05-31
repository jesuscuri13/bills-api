import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { ContactNotFoundException } from '@modules/contacts/domain';
import { GetContactQuery } from './get-contact.query';
import { ContactDto } from '../../dto';
import { toContactDto } from '../../mappers/contact.mapper';

@QueryHandler(GetContactQuery)
export class GetContactHandler implements IQueryHandler<GetContactQuery> {
  constructor(
    @Inject('IContactRepository')
    private readonly contactRepository: IContactRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetContactQuery): Promise<ContactDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const contact = await this.contactRepository.findById(query.contactId);
    if (!contact || contact.workspaceId !== query.workspaceId) {
      throw new ContactNotFoundException(query.contactId);
    }

    return toContactDto(contact);
  }
}
