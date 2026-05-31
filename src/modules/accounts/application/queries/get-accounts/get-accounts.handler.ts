import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetAccountsQuery } from './get-accounts.query';
import { AccountDto } from '../../dto';
import { toAccountDto } from '../../mappers/account.mapper';

@QueryHandler(GetAccountsQuery)
export class GetAccountsHandler implements IQueryHandler<GetAccountsQuery> {
  constructor(
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetAccountsQuery): Promise<AccountDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const accounts = await this.accountRepository.findByWorkspaceId(query.workspaceId);
    return accounts.map(toAccountDto);
  }
}
