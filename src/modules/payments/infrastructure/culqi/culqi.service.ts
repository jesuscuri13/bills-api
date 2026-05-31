import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CulqiCheckoutRequest, CulqiCheckoutResponse, CulqiChargeRequest, CulqiChargeResponse } from './types';

@Injectable()
export class CulqiService {
  private readonly apiKey: string | undefined;
  private readonly publishableKey: string | undefined;
  private readonly webhookSecret: string | undefined;
  private readonly apiBaseUrl = 'https://api.culqi.com/v2';

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('CULQI_API_KEY');
    this.publishableKey = this.configService.get<string>('CULQI_PUBLISHABLE_KEY');
    this.webhookSecret = this.configService.get<string>('CULQI_WEBHOOK_SECRET');
  }

  /**
   * Inicia un checkout con Culqi (usuario será redirigido)
   */
  async createCheckout(request: CulqiCheckoutRequest): Promise<CulqiCheckoutResponse> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/checkouts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: request.amount,
          currency: request.currency,
          description: request.description,
          order_id: request.order_id,
          client_details: request.client_details,
          return_url: request.return_url,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Culqi checkout error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Culqi checkout error:', error);
      throw error;
    }
  }

  /**
   * Cobra directo a una tarjeta/Yape/Plin guardada
   */
  async chargePaymentMethod(
    request: CulqiChargeRequest,
  ): Promise<CulqiChargeResponse> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/charges`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: request.amount,
          currency: request.currency,
          description: request.description,
          order_id: request.order_id,
          source_id: request.source.id, // token del método guardado
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Culqi charge error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Culqi charge error:', error);
      throw error;
    }
  }

  /**
   * Valida la firma del webhook de Culqi
   * (Culqi envía un header 'X-Culqi-Signature' con HMAC-SHA256)
   */
  validateWebhookSignature(payload: string, signature: string): boolean {
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(payload)
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Webhook signature validation error:', error);
      return false;
    }
  }

  /**
   * Genera token para método de pago (tarjeta, Yape, Plin)
   * Esto normalmente se hace en el frontend, pero incluimos para completitud
   */
  getPublishableKey(): string | undefined {
    return this.publishableKey;
  }
}
