import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import { RecurringTransactionNotFoundException } from '@modules/recurring-transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { DeleteRecurringCommand } from './delete-recurring.command';

@CommandHandler(DeleteRecurringCommand)
export class DeleteRecurringHandler implements ICommandHandler<DeleteRecurringCommand> {
  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
  ) {}

  async execute(cmd: DeleteRecurringCommand): Promise<void> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const recurring = await this.repo.findById(cmd.recurringId);
    if (!recurring || recurring.workspaceId !== cmd.workspaceId) {
      throw new RecurringTransactionNotFoundException(cmd.recurringId);
    }

    recurring.archive();
    await this.repo.save(recurring);
  }
}
