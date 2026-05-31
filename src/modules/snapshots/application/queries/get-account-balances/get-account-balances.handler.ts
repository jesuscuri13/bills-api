import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException, BadRequestException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import type { IAccountRepository } from '@modules/accounts/domain';
import { PrismaService } from '@common/infrastructure/prisma';
import { GetAccountBalancesQuery } from './get-account-balances.query';
import type { AccountBalanceDto } from '../../dto';

@QueryHandler(GetAccountBalancesQuery)
export class GetAccountBalancesHandler implements IQueryHandler<GetAccountBalancesQuery> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    @Inject('IAccountRepository')
    private readonly accountRepository: IAccountRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(query: GetAccountBalancesQuery): Promise<AccountBalanceDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const account = await this.accountRepository.findById(query.accountId);
    if (!account || account.workspaceId !== query.workspaceId) {
      throw new BadRequestException(`Account not found: ${query.accountId}`);
    }

    const rows = await this.prisma.accountBalance.findMany({
      where: {
        accountId: query.accountId,
        deletedAt: null,
        date: {
          gte: new Date(query.from),
          lte: new Date(query.to),
        },
      },
      orderBy: { date: 'asc' },
    });

    return rows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      date: r.date.toISOString().split('T')[0],
      balanceCents: Math.round(Number(r.balance) * 100),
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
