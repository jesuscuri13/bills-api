import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ITransactionRepository } from '@modules/transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetTransactionsQuery } from './get-transactions.query';
import { TransactionDto } from '../../dto';
import { toTransactionDto } from '../../mappers/transaction.mapper';

@QueryHandler(GetTransactionsQuery)
export class GetTransactionsHandler implements IQueryHandler<GetTransactionsQuery> {
  constructor(
    @Inject('ITransactionRepository')
    private readonly transactionRepository: ITransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetTransactionsQuery): Promise<TransactionDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(query.workspaceId, query.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    // Hidden (reversal) records only visible to OWNER or ADMIN
    const canSeeHidden = member.role.canArchiveContent();
    const includeHidden = query.filters.includeHidden && canSeeHidden;

    const aggregates = await this.transactionRepository.findByWorkspaceId(
      query.workspaceId,
      { ...query.filters, includeHidden, limit: query.filters.limit ?? 50, offset: query.filters.offset ?? 0 },
    );

    return aggregates.map(toTransactionDto);
  }
}
