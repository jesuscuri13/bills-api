# Payment Flow - Payments Module

## Arquitectura

El módulo de pagos implementa **CQRS + Domain-Driven Design** con Culqi como proveedor de pagos.

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUJO DE PAGOS (CULQI)                       │
└─────────────────────────────────────────────────────────────────┘

1. INICIALIZAR PAGO
   ├─ POST /payments/initialize
   │  └─ InitializePaymentCommand (maneja todo)
   │     ├─ Crear PaymentTransaction (status: PENDING)
   │     ├─ Si hay paymentMethodId: status PROCESSING (cobro directo)
   │     ├─ Si NO hay método guardado:
   │     │  └─ CulqiService.createCheckout()
   │     │     └─ fetch('https://api.culqi.com/v2/checkouts')
   │     │        └─ Retorna checkout_url
   │     └─ Si Culqi no disponible: status PENDING_REVIEW (fallback manual)
   └─ Respuesta: {transactionId, amountCents, status, checkoutUrl?}

2. USUARIO COMPLETA EL PAGO (en Culqi)
   ├─ Usuario abre checkoutUrl
   ├─ Paga en UI de Culqi (tarjeta, Yape, Plin)
   └─ Culqi redirige a return_url

3. WEBHOOK DE CULQI (Asincrónico)
   ├─ POST /payments/webhook/culqi (sin auth)
   │  ├─ Validar firma HMAC-SHA256
   │  ├─ ConfirmPaymentCommand
   │  │  ├─ Actualizar PaymentTransaction (status: COMPLETED/FAILED)
   │  │  └─ Emitir PaymentCompletedEvent o PaymentFailedEvent
   │  └─ PaymentCompletedEventHandler (en SubscriptionsModule)
   │     └─ Actualizar Subscription (status: ACTIVE)
   └─ Respuesta: {success: true}

4. OPCIONALES: COBRO DIRECTO (Método guardado)
   ├─ Si usuario tiene método guardado
   ├─ CulqiService.chargePaymentMethod()
   │  └─ fetch('https://api.culqi.com/v2/charges')
   └─ Respuesta inmediata: {status: COMPLETED/FAILED}
```

## Flujo Detallado por Estado

### Estado: PENDING
- La transacción fue creada pero aún no procesada
- El usuario recibe una URL de checkout de Culqi
- Esperando webhook de Culqi

### Estado: PROCESSING
- Cobro directo a método guardado está en proceso
- TODO: Implementar reintentos automáticos

### Estado: COMPLETED
- Pago exitoso
- Webhook de Culqi confirmó `charge.completed`
- PaymentCompletedEvent activó la suscripción

### Estado: FAILED
- Pago rechazado o cancelado
- Webhook de Culqi confirmó `charge.failed`
- PaymentFailedEvent marcó suscripción como PAST_DUE

## Eventos Publicados

### PaymentCompletedEvent
```typescript
new PaymentCompletedEvent(
  transactionId,      // ID de la transacción
  userId,             // Usuario que pagó
  subscriptionId,     // Suscripción a activar (null si es pago manual)
  amountCents,        // Monto en centavos
  targetPlan,         // Plan al que se sube (desde transaction.metadata)
)
```
**Manejador**: `PaymentCompletedEventHandler` — vive en **SubscriptionsModule**
- Actualiza suscripción a `status: ACTIVE`
- Calcula períodos `currentPeriodStart` y `currentPeriodEnd`

### PaymentFailedEvent
```typescript
new PaymentFailedEvent(
  transactionId,      // ID de la transacción
  userId,             // Usuario afectado
  errorMessage,       // Razón del fallo
)
```
**Manejador**: `PaymentFailedEventHandler` — vive en **SubscriptionsModule**
- Marca suscripción como `status: PAST_DUE`
- Registra razón del fallo en `failureReason`

## Seguridad

### Validación de Webhook
- Culqi envía header `X-Culqi-Signature` (HMAC-SHA256)
- CulqiService.validateWebhookSignature() verifica la firma
- Sin firma válida → 401 Unauthorized

### Almacenamiento de Credenciales
- API Keys encriptadas en tabla `provider_configs`
- Las credenciales se descifran en runtime
- Tokens de métodos guardados se almacenan con `providerTokenId`

## Configuración Requerida

```bash
# .env
CULQI_API_KEY=sk_test_xxxxxxxxxxxxx           # API Key (test o producción)
CULQI_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx   # Llave pública (para frontend)
CULQI_WEBHOOK_SECRET=whsec_test_xxxxxxxxxxxxx # Secret para validar webhooks
FRONTEND_URL=http://localhost:3000             # URL de return después del checkout
```

## Repositorios

### PaymentTransactionRepository
```typescript
interface PaymentTransactionRepository {
  save(data): Promise<PaymentTransaction>
  findById(id): Promise<PaymentTransaction>
  update(id, updates): Promise<PaymentTransaction>
  findByUserId(userId): Promise<PaymentTransaction[]>
}
```

### PaymentMethodRepository
```typescript
interface PaymentMethodRepository {
  save(data): Promise<PaymentMethod>
  findByUserId(userId): Promise<PaymentMethod[]>
  findById(id): Promise<PaymentMethod>
  deleteById(id): Promise<void>
}
```

## Casos de Uso Futuro

- [ ] Reintentos automáticos para cobros fallidos (retry policy)
- [ ] Cobro recurrente automático (suscripción activa)
- [ ] Reembolsos parciales/totales
- [ ] Historial de intentos de pago
- [ ] Cancelación de suscripción con reembolso prorrateado
- [ ] Soporte para múltiples proveedores (Niubiz, Stripe, etc.)
