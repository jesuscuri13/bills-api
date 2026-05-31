import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '@common/infrastructure/prisma';
import { ListUsersQuery } from './list-users.query';

@QueryHandler(ListUsersQuery)
export class ListUsersHandler implements IQueryHandler<ListUsersQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute(_query: ListUsersQuery) {
    return this.prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true, email: true, name: true, role: true, isActive: true, createdAt: true,
        subscription: { select: { plan: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
