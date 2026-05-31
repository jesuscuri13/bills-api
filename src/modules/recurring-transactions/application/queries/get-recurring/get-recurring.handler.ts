import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import { RecurringTransactionNotFoundException } from '@modules/recurring-transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetRecurringQuery } from './get-recurring.query';
import { toRecurringDto } from '../../mappers/recurring-transaction.mapper';
import type { RecurringTransactionDto } from '../../dto';

@QueryHandler(GetRecurringQuery)
export class GetRecurringHandler implements IQueryHandler<GetRecurringQuery> {
  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(query: GetRecurringQuery): Promise<RecurringTransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const recurring = await this.repo.findById(query.recurringId);
    if (!recurring || recurring.workspaceId !== query.workspaceId) {
      throw new RecurringTransactionNotFoundException(query.recurringId);
    }

    return toRecurringDto(recurring);
  }
}
