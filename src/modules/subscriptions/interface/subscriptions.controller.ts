import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { QueryBus, CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, AdminGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  GetSubscriptionQuery,
  ListPlansQuery,
  RequestUpgradeCommand,
  AdminOverrideSubscriptionCommand,
} from '../application';
import { UpgradeSubscriptionRequestDto } from './dto';
import { SubscriptionPresenter } from './presenters';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMySubscription(@CurrentUser() user: AuthenticatedUser) {
    const subscription = await this.queryBus.execute(new GetSubscriptionQuery(user.id));
    return SubscriptionPresenter.fromDto(subscription);
  }

  @Get('plans')
  async listPlans() {
    return this.queryBus.execute(new ListPlansQuery());
  }

  @Post('request-upgrade')
  @UseGuards(JwtAuthGuard)
  async requestUpgrade(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      planId: string;
      referenceCode?: string;
      bankName?: string;
    },
  ) {
    return await this.commandBus.execute(
      new RequestUpgradeCommand(user.id, body.planId, body.referenceCode, body.bankName),
    );
  }

  @Post('admin/override')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async adminOverride(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      targetUserId: string;
      planId: string;
      reason: string;
    },
  ) {
    return await this.commandBus.execute(
      new AdminOverrideSubscriptionCommand(user.id, body.targetUserId, body.planId, body.reason),
    );
  }
}
