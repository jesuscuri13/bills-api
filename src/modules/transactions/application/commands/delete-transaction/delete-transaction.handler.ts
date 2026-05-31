import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { ITransactionRepository } from '@modules/transactions/domain';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { TransactionNotFoundException, TransactionDeletedEvent } from '@modules/transactions/domain';
import { DeleteTransactionCommand } from './delete-transaction.command';

@CommandHandler(DeleteTransactionCommand)
export class DeleteTransactionHandler implements ICommandHandler<DeleteTransactionCommand> {
  constructor(
    @Inject('ITransactionRepository')
    private readonly transactionRepository: ITransactionRepository,
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('IContactRepository')
    private readonly contactRepository: IContactRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeleteTransactionCommand): Promise<void> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canArchiveContent()) throw new ForbiddenException('Permisos insuficientes');

    const aggregate = await this.transactionRepository.findById(command.transactionId);
    if (!aggregate || aggregate.transaction.workspaceId !== command.workspaceId) {
      throw new TransactionNotFoundException(command.transactionId);
    }

    const { transaction, entries, loanRecords } = aggregate;
    const txType = transaction.type;

    // Compute reversal for each account entry
    const accountUpdates: { accountId: string; newBalanceCents: number }[] = [];

    for (const entry of entries) {
      const account = await this.accountRepository.findById(entry.accountId);
      if (!account) continue;

      let delta: number;

      if (txType.isTransfer()) {
        // Use running balance diff to determine the delta
        const prevBalance = await this.transactionRepository.findPrevRunningBalanceCents(
          entry.accountId,
          entry.createdAt,
          entry.id,
        ) ?? account.initialBalanceCents;
        delta = entry.runningBalanceCents - prevBalance;
      } else if (entry.expenseAmountCents != null) {
        delta = -entry.expenseAmountCents;
      } else if (entry.incomeAmountCents != null) {
        delta = entry.incomeAmountCents;
      } else if (entry.loanAmountCents != null) {
        delta = txType.primaryAccountDeltaSign() * entry.loanAmountCents;
      } else {
        delta = 0;
      }

      accountUpdates.push({
        accountId: entry.accountId,
        newBalanceCents: account.currentBalanceCents - delta,
      });
    }

    // Compute reversal for contact balance (loan transactions)
    let contactUpdate: { contactId: string; newBalanceCents: number } | undefined;
    if (txType.isLoan() && transaction.contactId && loanRecords.length > 0) {
      const contact = await this.contactRepository.findById(transaction.contactId);
      if (contact) {
        const loanRecord = loanRecords[0];
        const contactDelta = txType.contactDeltaSign() * loanRecord.amountCents;
        contactUpdate = {
          contactId: contact.id,
          newBalanceCents: contact.currentBalanceCents - contactDelta,
        };
      }
    }

    await this.transactionRepository.softDelete({
      transactionId: transaction.id,
      entryIds: entries.map((e) => e.id),
      accountUpdates,
      loanRecordIds: loanRecords.map((r) => r.id),
      contactUpdate,
    });
    this.eventBus.publish(new TransactionDeletedEvent(transaction.id, command.workspaceId, command.userId));
  }
}
