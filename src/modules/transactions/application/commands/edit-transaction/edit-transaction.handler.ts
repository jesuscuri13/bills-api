import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { ITransactionRepository } from '@modules/transactions/domain';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Transaction, TransactionType, TransactionNotFoundException, TransactionCreatedEvent } from '@modules/transactions/domain';
import { generateId } from '@common/utils/id-generator';
import { EditTransactionCommand } from './edit-transaction.command';
import { TransactionDto } from '../../dto';
import { toTransactionDto } from '../../mappers/transaction.mapper';

@CommandHandler(EditTransactionCommand)
export class EditTransactionHandler implements ICommandHandler<EditTransactionCommand> {
  constructor(
    @Inject('ITransactionRepository') private readonly transactionRepository: ITransactionRepository,
    @Inject('IAccountRepository') private readonly accountRepository: IAccountRepository,
    @Inject('IContactRepository') private readonly contactRepository: IContactRepository,
    @Inject('IWorkspaceRepository') private readonly workspaceRepository: IWorkspaceRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: EditTransactionCommand): Promise<TransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(command.workspaceId, command.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const original = await this.transactionRepository.findById(command.transactionId);
    if (!original || original.transaction.workspaceId !== command.workspaceId) {
      throw new TransactionNotFoundException(command.transactionId);
    }
    if (original.transaction.isHidden) {
      throw new BadRequestException('No se puede editar una transacción de anulación');
    }

    const { transaction: origTx, entries: origEntries, loanRecords: origLoanRecords } = original;
    const origType = origTx.type;

    // ─── Build reversal (negates original) ────────────────────────────────────
    const reversalId = generateId();
    const reversalTx = Transaction.create(
      reversalId,
      command.workspaceId,
      origTx.date,
      `[Anulación] ${origTx.description}`,
      origTx.getTypeValue(),
      command.userId,
      { comment: origTx.comment ?? undefined, categoryId: origTx.categoryId ?? undefined, contactId: origTx.contactId ?? undefined, reversalOfId: origTx.id, isHidden: true },
    );

    const reversalEntries: Parameters<ITransactionRepository['ghostEdit']>[0]['reversalEntries'] = [];
    const reversalAccountUpdates: { accountId: string; newBalanceCents: number }[] = [];

    for (const entry of origEntries) {
      const account = await this.accountRepository.findById(entry.accountId);
      if (!account) continue;

      let delta: number;
      if (entry.expenseAmountCents != null) delta = -entry.expenseAmountCents;
      else if (entry.incomeAmountCents != null) delta = entry.incomeAmountCents;
      else if (entry.loanAmountCents != null) delta = origType.primaryAccountDeltaSign() * entry.loanAmountCents;
      else if (entry.transferAmountCents != null) {
        const prev = await this.transactionRepository.findPrevRunningBalanceCents(entry.accountId, entry.createdAt, entry.id) ?? account.initialBalanceCents;
        delta = entry.runningBalanceCents - prev;
      } else delta = 0;

      const newBalance = account.currentBalanceCents - delta;
      reversalAccountUpdates.push({ accountId: entry.accountId, newBalanceCents: newBalance });

      reversalEntries.push({
        id: generateId(),
        accountId: entry.accountId,
        runningBalanceCents: newBalance,
        ...(entry.expenseAmountCents != null && { incomeAmountCents: entry.expenseAmountCents }),
        ...(entry.incomeAmountCents != null && { expenseAmountCents: entry.incomeAmountCents }),
        ...(entry.transferAmountCents != null && { transferAmountCents: entry.transferAmountCents }),
        ...(entry.loanAmountCents != null && { loanAmountCents: entry.loanAmountCents }),
      });
    }

    let reversalLoanRecord: Parameters<ITransactionRepository['ghostEdit']>[0]['reversalLoanRecord'];
    let reversalContactUpdate: Parameters<ITransactionRepository['ghostEdit']>[0]['reversalContactUpdate'];

    if (origType.isLoan() && origTx.contactId && origLoanRecords.length > 0) {
      const contact = await this.contactRepository.findById(origTx.contactId);
      if (contact) {
        const loanRecord = origLoanRecords[0];
        const contactDelta = origType.contactDeltaSign() * loanRecord.amountCents;
        const newContactBalance = contact.currentBalanceCents - contactDelta;
        reversalLoanRecord = {
          id: generateId(),
          contactId: contact.id,
          description: `[Anulación] ${origTx.description}`,
          amountCents: loanRecord.amountCents,
          runningBalanceCents: newContactBalance,
        };
        reversalContactUpdate = { contactId: contact.id, newBalanceCents: newContactBalance };
      }
    }

    // ─── Build new corrected transaction ──────────────────────────────────────
    // Merge command fields with origTx to support partial PATCH (omitted fields keep original value)
    const effectiveContactId = command.options?.contactId ?? origTx.contactId ?? undefined;
    const origToAccountId = origEntries.find((e) => e.accountId !== command.accountId)?.accountId;
    const effectiveToAccountId = command.options?.toAccountId ?? origToAccountId;

    const newType = TransactionType.create(command.type);
    if (newType.requiresToAccount() && !effectiveToAccountId) {
      throw new BadRequestException('toAccountId es requerido para transacciones de transferencia');
    }
    if (newType.requiresContact() && !effectiveContactId) {
      throw new BadRequestException('contactId es requerido para transacciones de préstamo');
    }

    const newAccount = await this.accountRepository.findById(command.accountId);
    if (!newAccount || newAccount.workspaceId !== command.workspaceId) {
      throw new BadRequestException(`Account not found: ${command.accountId}`);
    }

    // After reversal, the new account balance reflects the reverted state
    const accountAfterReversal = reversalAccountUpdates.find((u) => u.accountId === command.accountId)?.newBalanceCents ?? newAccount.currentBalanceCents;
    const primarySign = newType.primaryAccountDeltaSign();
    const primaryNewBalance = accountAfterReversal + primarySign * command.amountCents;

    const newTxId = generateId();
    const newTx = Transaction.create(
      newTxId,
      command.workspaceId,
      command.date,
      command.description,
      command.type,
      command.userId,
      { comment: command.options?.comment, categoryId: command.options?.categoryId, contactId: effectiveContactId, reversalOfId: origTx.id },
    );

    const newEntries: Parameters<ITransactionRepository['ghostEdit']>[0]['newEntries'] = [{
      id: generateId(),
      accountId: command.accountId,
      runningBalanceCents: primaryNewBalance,
      ...(newType.isExpense() && { expenseAmountCents: command.amountCents }),
      ...(newType.isIncome() && { incomeAmountCents: command.amountCents }),
      ...(newType.isTransfer() && { transferAmountCents: command.amountCents }),
      ...(newType.isLoan() && { loanAmountCents: command.amountCents }),
    }];

    const newAccountUpdates: { accountId: string; newBalanceCents: number }[] = [
      { accountId: command.accountId, newBalanceCents: primaryNewBalance },
    ];

    if (newType.isTransfer()) {
      const toAccount = await this.accountRepository.findById(effectiveToAccountId!);
      if (!toAccount || toAccount.workspaceId !== command.workspaceId) {
        throw new BadRequestException(`Destination account not found`);
      }
      const toAfterReversal = reversalAccountUpdates.find((u) => u.accountId === toAccount.id)?.newBalanceCents ?? toAccount.currentBalanceCents;
      const toNewBalance = toAfterReversal + command.amountCents;
      newEntries.push({ id: generateId(), accountId: toAccount.id, runningBalanceCents: toNewBalance, transferAmountCents: command.amountCents });
      newAccountUpdates.push({ accountId: toAccount.id, newBalanceCents: toNewBalance });
    }

    let newLoanRecord: Parameters<ITransactionRepository['ghostEdit']>[0]['newLoanRecord'];
    let newContactUpdate: Parameters<ITransactionRepository['ghostEdit']>[0]['newContactUpdate'];

    if (newType.isLoan()) {
      const contact = await this.contactRepository.findById(effectiveContactId!);
      if (!contact || contact.workspaceId !== command.workspaceId) {
        throw new BadRequestException(`Contact not found`);
      }
      const contactAfterReversal = reversalContactUpdate?.newBalanceCents ?? contact.currentBalanceCents;
      const contactSign = newType.contactDeltaSign();
      const newContactBalance = contactAfterReversal + contactSign * command.amountCents;
      newLoanRecord = { id: generateId(), contactId: contact.id, description: command.description, amountCents: command.amountCents, runningBalanceCents: newContactBalance };
      newContactUpdate = { contactId: contact.id, newBalanceCents: newContactBalance };
    }

    await this.transactionRepository.ghostEdit({
      reversalTransaction: reversalTx,
      reversalEntries,
      reversalAccountUpdates,
      reversalLoanRecord,
      reversalContactUpdate,
      newTransaction: newTx,
      newEntries,
      newAccountUpdates,
      newLoanRecord,
      newContactUpdate,
    });

    const saved = await this.transactionRepository.findById(newTxId);
    this.eventBus.publish(new TransactionCreatedEvent(newTxId, command.workspaceId, command.userId, command.type, command.amountCents));
    return toTransactionDto(saved!);
  }
}
