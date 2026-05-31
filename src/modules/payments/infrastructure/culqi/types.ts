// Request/Response types para API de Culqi
export interface CulqiCheckoutRequest {
  amount: number; // en centavos
  currency: string; // "PEN"
  description: string;
  order_id: string; // payment_transaction_id
  client_details: {
    email: string;
  };
  return_url: string; // URL para redirigir después del checkout
}

export interface CulqiCheckoutResponse {
  id: string; // token de checkout para redirigir
  checkout_url: string;
  created_at: string;
  expires_at: string;
}

export interface CulqiChargeRequest {
  amount: number;
  currency: string;
  description: string;
  order_id: string;
  source: {
    id: string; // token del método de pago guardado
    type: 'card' | 'yape' | 'plin';
  };
}

export interface CulqiChargeResponse {
  id: string; // transaction_id en Culqi
  amount: number;
  status: 'completed' | 'failed' | 'pending';
  created_at: string;
  error_message?: string;
}

export interface CulqiWebhookPayload {
  event: string; // "charge.completed", "charge.failed"
  data: {
    id: string;
    amount: number;
    status: string;
    order_id: string;
    error_message?: string;
  };
}
