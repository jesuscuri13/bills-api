import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '@common/infrastructure/prisma';
import { ListSubscriptionsQuery } from './list-subscriptions.query';

@QueryHandler(ListSubscriptionsQuery)
export class ListSubscriptionsHandler implements IQueryHandler<ListSubscriptionsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute(_query: ListSubscriptionsQuery) {
    return this.prisma.subscription.findMany({
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
