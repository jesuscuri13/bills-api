import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@common/infrastructure/prisma';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { GetSuggestionsQuery } from './get-suggestions.query';

export interface SuggestionsDto {
  categories: { id: string; name: string; type: string; icon: string | null; color: string | null; count: number }[];
  contacts: { id: string; name: string; count: number }[];
}

const LOOKBACK_DAYS = 30;
const TOP_N = 5;

@QueryHandler(GetSuggestionsQuery)
export class GetSuggestionsHandler implements IQueryHandler<GetSuggestionsQuery> {
  constructor(
    private readonly prisma: PrismaService,
    @Inject('IWorkspaceRepository') private readonly workspaceRepo: IWorkspaceRepository,
  ) {}

  async execute(query: GetSuggestionsQuery): Promise<SuggestionsDto> {
    const member = await this.workspaceRepo.findMemberByWorkspaceAndUser(query.workspaceId, query.userId);
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const since = new Date();
    since.setDate(since.getDate() - LOOKBACK_DAYS);

    const [categoryRows, contactRows] = await Promise.all([
      this.prisma.transaction.groupBy({
        by: ['categoryId'],
        where: { workspaceId: query.workspaceId, deletedAt: null, isHidden: false, categoryId: { not: null }, date: { gte: since } },
        _count: { categoryId: true },
        orderBy: { _count: { categoryId: 'desc' } },
        take: TOP_N,
      }),
      this.prisma.transaction.groupBy({
        by: ['contactId'],
        where: { workspaceId: query.workspaceId, deletedAt: null, isHidden: false, contactId: { not: null }, date: { gte: since } },
        _count: { contactId: true },
        orderBy: { _count: { contactId: 'desc' } },
        take: TOP_N,
      }),
    ]);

    const categoryIds = categoryRows.map((r) => r.categoryId!);
    const contactIds = contactRows.map((r) => r.contactId!);

    const [categories, contacts] = await Promise.all([
      this.prisma.category.findMany({ where: { id: { in: categoryIds }, deletedAt: null } }),
      this.prisma.contact.findMany({ where: { id: { in: contactIds }, deletedAt: null } }),
    ]);

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const contactMap = new Map(contacts.map((c) => [c.id, c]));

    return {
      categories: categoryRows
        .filter((r) => categoryMap.has(r.categoryId!))
        .map((r) => {
          const cat = categoryMap.get(r.categoryId!)!;
          return { id: cat.id, name: cat.name, type: cat.type, icon: cat.icon, color: cat.color, count: r._count.categoryId };
        }),
      contacts: contactRows
        .filter((r) => contactMap.has(r.contactId!))
        .map((r) => {
          const con = contactMap.get(r.contactId!)!;
          return { id: con.id, name: con.name, count: r._count.contactId };
        }),
    };
  }
}
