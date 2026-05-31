import {
  Controller, Get, Patch, Post, Param, Body, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '@modules/auth/interface/guards/jwt-auth.guard';
import { AdminGuard } from '@modules/auth/interface/guards/admin.guard';
import {
  ListUsersQuery,
  ListSubscriptionsQuery,
  ListAdminPlansQuery,
  UpdatePlanCommand,
  UpdatePlanDto,
  ListExchangeRatesQuery,
  SetExchangeRateCommand,
  SetExchangeRateDto,
} from '../application';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('users')
  listUsers() {
    return this.queryBus.execute(new ListUsersQuery());
  }

  @Get('subscriptions')
  listSubscriptions() {
    return this.queryBus.execute(new ListSubscriptionsQuery());
  }

  @Get('plans')
  listPlans() {
    return this.queryBus.execute(new ListAdminPlansQuery());
  }

  @Patch('plans/:plan')
  @HttpCode(HttpStatus.OK)
  updatePlan(@Param('plan') plan: string, @Body() dto: UpdatePlanDto) {
    return this.commandBus.execute(new UpdatePlanCommand(plan, dto));
  }

  @Get('exchange-rates')
  listExchangeRates(
    @Query('from') fromCurrency?: string,
    @Query('to') toCurrency?: string,
    @Query('limit') limit?: number,
  ) {
    return this.queryBus.execute(new ListExchangeRatesQuery(fromCurrency, toCurrency, limit ? Number(limit) : 50));
  }

  @Post('exchange-rates')
  @HttpCode(HttpStatus.OK)
  setExchangeRate(@Body() dto: SetExchangeRateDto) {
    return this.commandBus.execute(
      new SetExchangeRateCommand(dto.fromCurrency, dto.toCurrency, dto.rate, dto.date, dto.source ?? 'MANUAL'),
    );
  }
}
