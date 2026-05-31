import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { ITransactionRepository } from '@modules/transactions/domain';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IContactRepository } from '@modules/contacts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { Transaction, TransactionType, TransactionCreatedEvent } from '@modules/transactions/domain';
import { generateId } from '@common/utils/id-generator';
import { CreateTransactionCommand } from './create-transaction.command';
import { TransactionDto } from '../../dto';
import { toTransactionDto } from '../../mappers/transaction.mapper';

@CommandHandler(CreateTransactionCommand)
export class CreateTransactionHandler implements ICommandHandler<CreateTransactionCommand> {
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

  async execute(command: CreateTransactionCommand): Promise<TransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    const txType = TransactionType.create(command.type);

    if (txType.requiresToAccount() && !command.options?.toAccountId) {
      throw new BadRequestException('toAccountId es requerido para transacciones de transferencia');
    }
    if (txType.requiresContact() && !command.options?.contactId) {
      throw new BadRequestException('contactId es requerido para transacciones de préstamo');
    }

    // Load primary account
    const account = await this.accountRepository.findById(command.accountId);
    if (!account || account.workspaceId !== command.workspaceId) {
      throw new BadRequestException(`Account not found: ${command.accountId}`);
    }

    const { amountCents } = command;
    const primarySign = txType.primaryAccountDeltaSign();

    if (primarySign < 0) {
      const availableCents = account.isCreditCard()
        ? (account.getAvailableCreditCents() ?? 0)
        : account.currentBalanceCents;
      if (availableCents < amountCents) {
        throw new BadRequestException('Saldo insuficiente en la cuenta seleccionada');
      }
    }

    const primaryNewBalance = account.currentBalanceCents + primarySign * amountCents;

    const transaction = Transaction.create(
      generateId(),
      command.workspaceId,
      command.date,
      command.description,
      command.type,
      command.userId,
      {
        comment: command.options?.comment,
        categoryId: command.options?.categoryId,
        contactId: command.options?.contactId,
        recurringId: command.options?.recurringId,
      },
    );

    // Build entries and account updates
    const entryId = generateId();
    const entries: Parameters<ITransactionRepository['create']>[0]['entries'] = [];
    const accountUpdates: { accountId: string; newBalanceCents: number }[] = [
      { accountId: command.accountId, newBalanceCents: primaryNewBalance },
    ];

    const primaryEntry = {
      id: entryId,
      accountId: command.accountId,
      runningBalanceCents: primaryNewBalance,
      ...(txType.isExpense() && { expenseAmountCents: amountCents }),
      ...(txType.isIncome() && { incomeAmountCents: amountCents }),
      ...(txType.isTransfer() && { transferAmountCents: amountCents }),
      ...(txType.isLoan() && { loanAmountCents: amountCents }),
    };
    entries.push(primaryEntry);

    // TRANSFER: second entry for destination account
    if (txType.isTransfer()) {
      const toAccount = await this.accountRepository.findById(command.options!.toAccountId!);
      if (!toAccount || toAccount.workspaceId !== command.workspaceId) {
        throw new BadRequestException(`Destination account not found: ${command.options!.toAccountId}`);
      }
      if (account.currencyCode !== toAccount.currencyCode) {
        throw new BadRequestException('No se puede transferir entre cuentas de distinta moneda');
      }
      const toNewBalance = toAccount.currentBalanceCents + amountCents;
      entries.push({
        id: generateId(),
        accountId: toAccount.id,
        runningBalanceCents: toNewBalance,
        transferAmountCents: amountCents,
      });
      accountUpdates.push({ accountId: toAccount.id, newBalanceCents: toNewBalance });
    }

    // LOAN: loan record + contact balance update
    let loanRecord: Parameters<ITransactionRepository['create']>[0]['loanRecord'];
    let contactUpdate: Parameters<ITransactionRepository['create']>[0]['contactUpdate'];

    if (txType.isLoan()) {
      const contact = await this.contactRepository.findById(command.options!.contactId!);
      if (!contact || contact.workspaceId !== command.workspaceId) {
        throw new BadRequestException(`Contact not found: ${command.options!.contactId}`);
      }
      const contactSign = txType.contactDeltaSign();
      const contactNewBalance = contact.currentBalanceCents + contactSign * amountCents;
      loanRecord = {
        id: generateId(),
        contactId: contact.id,
        description: command.description,
        amountCents,
        runningBalanceCents: contactNewBalance,
      };
      contactUpdate = { contactId: contact.id, newBalanceCents: contactNewBalance };
    }

    const saved = await this.transactionRepository.create({
      transaction,
      entries,
      accountUpdates,
      loanRecord,
      contactUpdate,
    });

    const aggregate = await this.transactionRepository.findById(saved.id);
    this.eventBus.publish(
      new TransactionCreatedEvent(saved.id, command.workspaceId, command.userId, command.type, command.amountCents),
    );
    return toTransactionDto(aggregate!);
  }
}
