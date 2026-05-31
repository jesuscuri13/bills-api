import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IAccountRepository } from '@modules/accounts/domain';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { SubscriptionRepository } from '@modules/subscriptions/domain';
import { Account, AccountLimitExceededException } from '@modules/accounts/domain';
import { generateId } from '@common/utils/id-generator';
import { PrismaService } from '@common/infrastructure/prisma';
import { CreateAccountCommand } from './create-account.command';
import { AccountDto } from '../../dto';
import { toAccountDto } from '../../mappers/account.mapper';

@CommandHandler(CreateAccountCommand)
export class CreateAccountHandler implements ICommandHandler<CreateAccountCommand> {
  constructor(
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    @Inject('SubscriptionRepository')
    private readonly subscriptionRepository: SubscriptionRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(command: CreateAccountCommand): Promise<AccountDto> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      command.workspaceId,
      command.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');
    if (!member.role.canCreateContent()) throw new ForbiddenException('Permisos insuficientes');

    // Check account limit against workspace owner's plan
    const members = await this.workspaceRepository.findMembersByWorkspace(command.workspaceId);
    const ownerMember = members.find((m) => m.role.isOwner());
    if (ownerMember) {
      const subscription = await this.subscriptionRepository.findByUserId(ownerMember.userId);
      if (subscription) {
        const planConfig = await this.prisma.planConfig.findUnique({
          where: { plan: subscription.getPlanValue() as any },
        });
        if (planConfig && planConfig.maxAccountsPerWorkspace !== -1) {
          const count = await this.accountRepository.countByWorkspaceId(command.workspaceId);
          if (count >= planConfig.maxAccountsPerWorkspace) {
            throw new AccountLimitExceededException(planConfig.maxAccountsPerWorkspace);
          }
        }
      }
    }

    const account = Account.create(
      generateId(),
      command.workspaceId,
      command.name,
      command.type,
      command.currencyCode,
      command.initialBalanceCents,
      command.options,
    );

    const saved = await this.accountRepository.save(account);
    return toAccountDto(saved);
  }
}
