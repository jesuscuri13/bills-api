import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { AccountNotFoundException } from '@modules/accounts/domain';
import { GetAccountQuery } from './get-account.query';
import { AccountDto } from '../../dto';
import { toAccountDto } from '../../mappers/account.mapper';

@QueryHandler(GetAccountQuery)
export class GetAccountHandler implements IQueryHandler<GetAccountQuery> {
  constructor(
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetAccountQuery): Promise<AccountDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const account = await this.accountRepository.findById(query.accountId);
    if (!account || account.workspaceId !== query.workspaceId) {
      throw new AccountNotFoundException(query.accountId);
    }

    return toAccountDto(account);
  }
}
