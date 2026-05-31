import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import { RecurringTransactionNotFoundException } from '@modules/recurring-transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { UpdateRecurringCommand } from './update-recurring.command';
import { toRecurringDto } from '../../mappers/recurring-transaction.mapper';
import type { RecurringTransactionDto } from '../../dto';

function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr.substring(0, 10) + 'T00:00:00.000Z');
}

@CommandHandler(UpdateRecurringCommand)
export class UpdateRecurringHandler implements ICommandHandler<UpdateRecurringCommand> {
  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(cmd: UpdateRecurringCommand): Promise<RecurringTransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const recurring = await this.repo.findById(cmd.recurringId);
    if (!recurring || recurring.workspaceId !== cmd.workspaceId) {
      throw new RecurringTransactionNotFoundException(cmd.recurringId);
    }

    recurring.update({
      description: cmd.updates.description,
      amountCents: cmd.updates.amountCents,
      categoryId: cmd.updates.categoryId,
      contactId: cmd.updates.contactId,
      endDate: cmd.updates.endDate !== undefined
        ? (cmd.updates.endDate ? parseLocalDate(cmd.updates.endDate) : null)
        : undefined,
      isActive: cmd.updates.isActive,
    });

    const saved = await this.repo.save(recurring);
    return toRecurringDto(saved);
  }
}
