import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Headers,
  UnauthorizedException,
  Param,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, AdminGuard } from '@modules/auth/interface/guards';
import { CurrentUser, type AuthenticatedUser } from '@modules/auth/interface/decorators';
import {
  InitializePaymentCommand,
  ConfirmPaymentCommand,
  ConfirmManualPaymentCommand,
  SavePaymentMethodCommand,
  GetPaymentMethodsQuery,
} from '../application';
import { InitializePaymentRequestDto, SavePaymentMethodRequestDto } from './dto';
import { CulqiService } from '../infrastructure/culqi';

interface CulqiWebhookPayload {
  event: string;
  data: {
    id: string;
    order_id: string;
    error_message?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly culqiService: CulqiService,
  ) {}

  @Post('initialize')
  @UseGuards(JwtAuthGuard)
  async initializePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InitializePaymentRequestDto,
  ) {
    return await this.commandBus.execute(
      new InitializePaymentCommand(user.id, user.email, dto.planId, dto.paymentMethodId),
    );
  }

  @Post('webhook/culqi')
  async culqiWebhook(
    @Body() payload: CulqiWebhookPayload,
    @Headers('x-culqi-signature') signature: string,
  ) {
    if (!signature || !this.culqiService.validateWebhookSignature(JSON.stringify(payload), signature)) {
      throw new UnauthorizedException('Firma de webhook inválida');
    }

    const { event, data } = payload;

    if (event === 'charge.completed') {
      await this.commandBus.execute(
        new ConfirmPaymentCommand(data.order_id, 'COMPLETED', data.id, payload),
      );
    } else if (event === 'charge.failed') {
      await this.commandBus.execute(
        new ConfirmPaymentCommand(
          data.order_id,
          'FAILED',
          data.id,
          { error_message: data.error_message, ...payload },
        ),
      );
    }

    return { success: true };
  }

  @Post('admin/confirm-manual/:transactionId')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async confirmManualPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('transactionId') transactionId: string,
    @Body() body: { approved: boolean; notes?: string },
  ) {
    return await this.commandBus.execute(
      new ConfirmManualPaymentCommand(transactionId, body.approved, user.id, body.notes),
    );
  }

  @Get('methods')
  @UseGuards(JwtAuthGuard)
  async listPaymentMethods(@CurrentUser() user: AuthenticatedUser) {
    return await this.queryBus.execute(new GetPaymentMethodsQuery(user.id));
  }

  @Post('methods')
  @UseGuards(JwtAuthGuard)
  async savePaymentMethod(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: SavePaymentMethodRequestDto,
  ) {
    return await this.commandBus.execute(
      new SavePaymentMethodCommand(
        user.id,
        body.token,
        body.provider,
        body.cardLast4,
        body.cardBrand,
        body.phoneNumber,
      ),
    );
  }
}
