import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { ContactNotFoundException } from '@modules/contacts/domain';
import { ArchiveContactCommand } from './archive-contact.command';
import { ContactDto } from '../../dto';
import { toContactDto } from '../../mappers/contact.mapper';

@CommandHandler(ArchiveContactCommand)
export class ArchiveContactHandler implements ICommandHandler<ArchiveContactCommand> {
  constructor(
    @Inject('IContactRepository')
    private readonly contactRepository: IContactRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: ArchiveContactCommand): Promise<ContactDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const contact = await this.contactRepository.findById(command.contactId);
    if (!contact || contact.workspaceId !== command.workspaceId) {
      throw new ContactNotFoundException(command.contactId);
    }

    contact.archive();
    const updated = await this.contactRepository.update(contact);
    return toContactDto(updated);
  }
}
