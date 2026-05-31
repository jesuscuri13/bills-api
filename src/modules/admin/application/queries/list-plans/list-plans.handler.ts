import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '@common/infrastructure/prisma';
import { ListAdminPlansQuery } from './list-plans.query';

@QueryHandler(ListAdminPlansQuery)
export class ListAdminPlansHandler implements IQueryHandler<ListAdminPlansQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute(_query: ListAdminPlansQuery) {
    return this.prisma.planConfig.findMany({ orderBy: { monthlyPriceCents: 'asc' } });
  }
}
