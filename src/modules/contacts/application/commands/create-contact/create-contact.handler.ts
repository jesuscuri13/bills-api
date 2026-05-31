import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Contact } from '@modules/contacts/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateContactCommand } from './create-contact.command';
import { ContactDto } from '../../dto';
import { toContactDto } from '../../mappers/contact.mapper';

@CommandHandler(CreateContactCommand)
export class CreateContactHandler implements ICommandHandler<CreateContactCommand> {
  constructor(
    @Inject('IContactRepository')
    private readonly contactRepository: IContactRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: CreateContactCommand): Promise<ContactDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const contact = Contact.create(generateId(), command.workspaceId, command.name, command.options);
    const saved = await this.contactRepository.save(contact);
    return toContactDto(saved);
  }
}
