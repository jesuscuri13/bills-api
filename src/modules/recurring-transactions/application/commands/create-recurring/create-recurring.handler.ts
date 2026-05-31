import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { IRecurringTransactionRepository } from '@modules/recurring-transactions/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { SubscriptionRepository } from '@modules/subscriptions/domain';
import { RecurringTransaction, RecurringNotAllowedException } from '@modules/recurring-transactions/domain';
import { generateId } from '@common/utils/id-generator';
import { PrismaService } from '@common/infrastructure/prisma';
import { CreateRecurringCommand } from './create-recurring.command';
import { toRecurringDto } from '../../mappers/recurring-transaction.mapper';
import type { RecurringTransactionDto } from '../../dto';

function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr.substring(0, 10) + 'T00:00:00.000Z');
}

@CommandHandler(CreateRecurringCommand)
export class CreateRecurringHandler implements ICommandHandler<CreateRecurringCommand> {
  constructor(
    @Inject('IRecurringTransactionRepository')
    private readonly repo: IRecurringTransactionRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(cmd: CreateRecurringCommand): Promise<RecurringTransactionDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      cmd.workspaceId, cmd.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    // Check canUseRecurring against workspace owner's plan
    const members = await this.workspaceRepository.findMembersByWorkspace(cmd.workspaceId);
    const ownerMember = members.find((m) => m.role.isOwner());
    if (ownerMember) {
      const subscription = await this.subscriptionRepository.findByUserId(ownerMember.userId);
      if (subscription) {
        const planConfig = await this.prisma.planConfig.findUnique({
          where: { plan: subscription.getPlanValue() as any },
        });
        if (planConfig && !planConfig.canUseRecurring) {
          throw new RecurringNotAllowedException();
        }
      }
    }

    const account = await this.accountRepository.findById(cmd.accountId);
    if (!account || account.workspaceId !== cmd.workspaceId) {
      throw new BadRequestException(`Account not found: ${cmd.accountId}`);
    }

    const startDate = parseLocalDate(cmd.startDate);
    const endDate = cmd.options?.endDate ? parseLocalDate(cmd.options.endDate) : undefined;

    const recurring = RecurringTransaction.create(generateId(), cmd.workspaceId, cmd.userId, {
      description: cmd.description,
      type: cmd.type,
      amountCents: cmd.amountCents,
      accountId: cmd.accountId,
      frequency: cmd.frequency,
      interval: cmd.interval,
      startDate,
      endDate,
      toAccountId: cmd.options?.toAccountId,
      categoryId: cmd.options?.categoryId,
      contactId: cmd.options?.contactId,
    });

    const saved = await this.repo.save(recurring);
    return toRecurringDto(saved);
  }
}
