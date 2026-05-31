import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ITransactionRepository } from '@modules/transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { TransactionNotFoundException } from '@modules/transactions/domain';
import { GetTransactionQuery } from './get-transaction.query';
import { TransactionDto } from '../../dto';
import { toTransactionDto } from '../../mappers/transaction.mapper';

@QueryHandler(GetTransactionQuery)
export class GetTransactionHandler implements IQueryHandler<GetTransactionQuery> {
  constructor(
    @Inject('ITransactionRepository')
    private readonly transactionRepository: ITransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetTransactionQuery): Promise<TransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId,
      query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const aggregate = await this.transactionRepository.findById(query.transactionId);
    if (!aggregate || aggregate.transaction.workspaceId !== query.workspaceId) {
      throw new TransactionNotFoundException(query.transactionId);
    }

    return toTransactionDto(aggregate);
  }
}
