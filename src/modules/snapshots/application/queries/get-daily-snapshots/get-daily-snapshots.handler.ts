import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject, ForbiddenException } from '@nestjs/common';
import type { IWorkspaceRepository } from '@modules/workspaces/domain';
import { PrismaService } from '@common/infrastructure/prisma';
import { GetDailySnapshotsQuery } from './get-daily-snapshots.query';
import type { DailySnapshotDto } from '../../dto';

@QueryHandler(GetDailySnapshotsQuery)
export class GetDailySnapshotsHandler implements IQueryHandler<GetDailySnapshotsQuery> {
  constructor(
    @Inject('IWorkspaceRepository')
    private readonly workspaceRepository: IWorkspaceRepository,
    private readonly prisma: PrismaService,
  ) {}

  async execute(query: GetDailySnapshotsQuery): Promise<DailySnapshotDto[]> {
    const member = await this.workspaceRepository.findMemberByWorkspaceAndUser(
      query.workspaceId, query.userId,
    );
    if (!member) throw new ForbiddenException('No eres miembro de este workspace');

    const rows = await this.prisma.dailySnapshot.findMany({
      where: {
        workspaceId: query.workspaceId,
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
      workspaceId: r.workspaceId,
      date: r.date.toISOString().split('T')[0],
      totalBalanceCents: Math.round(Number(r.totalBalance) * 100),
      dailyDiffCents: Math.round(Number(r.dailyDiff) * 100),
      estimatedTotalCents: r.estimatedTotal != null
        ? Math.round(Number(r.estimatedTotal) * 100)
        : null,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
