import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { AccountNotFoundException } from '@modules/accounts/domain';
import { ArchiveAccountCommand } from './archive-account.command';
import { AccountDto } from '../../dto';
import { toAccountDto } from '../../mappers/account.mapper';

@CommandHandler(ArchiveAccountCommand)
export class ArchiveAccountHandler implements ICommandHandler<ArchiveAccountCommand> {
  constructor(
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(command: ArchiveAccountCommand): Promise<AccountDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const account = await this.accountRepository.findById(command.accountId);
    if (!account || account.workspaceId !== command.workspaceId) {
      throw new AccountNotFoundException(command.accountId);
    }

    account.archive();
    const updated = await this.accountRepository.update(account);
    return toAccountDto(updated);
  }
}
