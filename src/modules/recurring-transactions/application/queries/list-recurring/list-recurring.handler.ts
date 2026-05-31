import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { ListRecurringQuery } from './list-recurring.query';
import { toRecurringDto } from '../../mappers/recurring-transaction.mapper';
import type { RecurringTransactionDto } from '../../dto';

@QueryHandler(ListRecurringQuery)
export class ListRecurringHandler implements IQueryHandler<ListRecurringQuery> {
  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: ListRecurringQuery): Promise<RecurringTransactionDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const list = await this.repo.findByWorkspaceId(query.workspaceId);
    return list.map(toRecurringDto);
  }
}
