import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import type { Response } from 'express';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import { ExportTransactionsQuery } from '../application/queries/export-transactions/export-transactions.query';

@Controller('workspaces/:workspaceId/export')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('transactions')
  async transactions(
    @Param('workspaceId') workspaceId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Res() res: Response,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    const csv: string = await this.queryBus.execute(
      new ExportTransactionsQuery(workspaceId, user.id, from, to),
    );
    const filename = `transactions-${from}-${to}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}
