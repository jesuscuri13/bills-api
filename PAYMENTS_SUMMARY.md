# 💳 Payments Module - Resumen Ejecutivo

## ¿Qué es?

Módulo completo de integración con **Culqi** (proveedor de pagos peruano) que maneja:
- ✅ Pagos con checkout (usuario abre URL de Culqi)
- ✅ Pagos directos con método guardado (tarjeta, Yape, Plin)
- ✅ Webhooks (confirmación asincrónica de Culqi)
- ✅ Eventos de dominio (activar/desactivar suscripciones)
- ✅ Seguridad (validación de firmas, almacenamiento seguro)

---

## Arquitectura

Sigue patrones **CQRS + DDD + Hexagonal**:

```
Interface Layer (HTTP)
  ↓
Application Layer (Commands/Queries)
  ├─ InitializePaymentCommand → Crea transacción + llama Culqi
  ├─ ConfirmPaymentCommand → Procesa webhook
  ├─ ConfirmManualPaymentCommand → Aprueba pago manual (admin)
  ├─ SavePaymentMethodCommand → Guarda método de pago
  └─ GetPaymentMethodsQuery → Lista métodos del usuario
  ↓
Domain Layer (Events)
  ├─ PaymentCompletedEvent → (manejado en SubscriptionsModule)
  └─ PaymentFailedEvent → (manejado en SubscriptionsModule)
  ↓
Infrastructure Layer
  ├─ CulqiService → Llamadas a API de Culqi
  └─ Repositories → Acceso a BD
```

---

## Flujo Completo

### 1️⃣ Usuario Inicia Pago

```
POST /payments/initialize
├─ Crear transacción (PENDING)
├─ Llamar Culqi API → generar checkout URL
└─ Retornar URL al usuario
```

### 2️⃣ Usuario Paga en Culqi

```
Usuario abre checkoutUrl
├─ Ingresa tarjeta/Yape/Plin
└─ Culqi procesa el pago
```

### 3️⃣ Webhook de Culqi (Asincrónico)

```
POST /payments/webhook/culqi
├─ Validar firma HMAC-SHA256
├─ Actualizar transacción (COMPLETED/FAILED)
├─ Publicar evento (PaymentCompletedEvent o PaymentFailedEvent)
└─ EventHandler actualiza Suscripción automáticamente
```

**Si pago exitoso:**
- Suscripción → ACTIVE
- Usuario puede usar plan PRO
- Período: 1 mes

**Si pago falló:**
- Suscripción → PAST_DUE
- Usuario en período de gracia
- Debe reintentar pago

---

## Archivos Principales

### Domain (Reglas de Negocio)
```
src/modules/payments/domain/
├─ events/
│  ├─ payment-completed.event.ts    ← Evento: pago exitoso
│  └─ payment-failed.event.ts       ← Evento: pago rechazado
├─ repositories/
│  ├─ payment-transaction.repository.ts
│  └─ payment-method.repository.ts
└─ exceptions/
   └─ invalid-payment-provider.exception.ts
```

### Application (CQRS)
```
src/modules/payments/application/
├─ commands/
│  ├─ initialize-payment/
│  │  └─ initialize-payment.handler.ts    ← Crear transacción + Culqi checkout
│  ├─ confirm-payment/
│  │  └─ confirm-payment.handler.ts       ← Procesar webhook
│  ├─ confirm-manual-payment/
│  │  └─ confirm-manual-payment.handler.ts ← Aprobación admin
│  └─ save-payment-method/
│     └─ save-payment-method.handler.ts   ← Guardar método de pago
└─ queries/
   └─ get-payment-methods/
      └─ get-payment-methods.handler.ts   ← Listar métodos del usuario
```

### Infrastructure (Implementación)
```
src/modules/payments/infrastructure/
├─ culqi/
│  ├─ culqi.service.ts              ← Llamadas a API Culqi
│  └─ types.ts                      ← Tipos de request/response
└─ repositories/
   ├─ payment-transaction.repository.ts
   └─ payment-method.repository.ts

Nota: Los event-handlers de PaymentCompleted/Failed viven en
src/modules/subscriptions/infrastructure/event-handlers/
porque modifican el agregado Subscription.
```

### Interface (HTTP)
```
src/modules/payments/interface/
├─ payments.controller.ts            ← Endpoints REST
└─ dto/                             ← Data Transfer Objects
```

---

## Endpoints

### 1. Inicializar Pago
```http
POST /payments/initialize
Authorization: Bearer <token>
Content-Type: application/json

{
  "planId": "PRO",              // Plan a comprar (FREE, BASIC, PRO)
  "paymentMethodId": null       // Null = checkout, ID = cobro directo
}

Response:
{
  "transactionId": "txn_abc123",
  "status": "PENDING_CHECKOUT",
  "amountCents": 9900,
  "checkoutUrl": "https://checkout.culqi.com/..."
}
```

### 2. Webhook de Culqi (SIN AUTH)
```http
POST /payments/webhook/culqi
X-Culqi-Signature: <firma HMAC-SHA256>
Content-Type: application/json

{
  "event": "charge.completed",
  "data": {
    "id": "chr_test_123",
    "order_id": "txn_abc123",
    "amount": 9900,           // Monto en centavos según planConfig.monthlyPriceCents
    "status": "completed"
  }
}
```

### 3. Listar Métodos de Pago
```http
GET /payments/methods
Authorization: Bearer <token>

Response:
[
  {
    "id": "pm_123",
    "cardLast4": "4242",
    "cardBrand": "VISA",
    "isDefault": true,
    "createdAt": "2026-04-27T10:00:00Z"
  }
]
```

### 4. Guardar Método de Pago
```http
POST /payments/methods
Authorization: Bearer <token>
Content-Type: application/json

{
  "token": "tok_test_visa_4242",     // Del JS de Culqi
  "provider": "CULQI",
  "cardLast4": "4242",
  "cardBrand": "VISA"
}
```

---

## Base de Datos

### Tablas Principales

**payment_transactions**
```
id                    // ID único
user_id               // Quién pagó
subscription_id       // Qué suscripción
payment_method_id     // Con qué método (opcional)
provider              // CULQI
amount_cents          // Monto en centavos desde planConfig.monthlyPriceCents
status                // PENDING, PROCESSING, COMPLETED, FAILED
provider_transaction_id  // ID en Culqi
webhook_data          // Raw del webhook (auditoría)
failure_reason        // Si falló, por qué
created_at, updated_at
```

**payment_methods**
```
id
user_id
provider              // CULQI
provider_token_id     // Token de Culqi (se guarda, no se expone)
card_last_4           // ••••4242
card_brand            // VISA, MASTERCARD
is_default            // Método principal
created_at, updated_at
```

**subscriptions** (actualizado por eventos)
```
status                // TRIAL, ACTIVE, PAST_DUE, CANCELLED
current_period_start  // Cuándo se activó
current_period_end    // Cuándo vence
```

---

## Seguridad

### 🔒 Validación de Webhooks
- Culqi envía header `X-Culqi-Signature` (HMAC-SHA256)
- Validamos con `CULQI_WEBHOOK_SECRET`
- Sin firma válida → 401 Unauthorized

### 🔒 Almacenamiento de Tokens
- Tokens de métodos guardados (`providerTokenId`) se guardan en BD
- Permite hacer cobros directos sin re-checkout
- Nunca exponemos el token completo

### 🔒 Variables de Entorno
```
CULQI_API_KEY              ← Privada, no commitear
CULQI_WEBHOOK_SECRET       ← Privada, no commitear
CULQI_PUBLISHABLE_KEY      ← Pública (para frontend)
```

---

## Estados de Transacción

```
PENDING
  ↓ (usuario completa checkout en Culqi)
COMPLETED ─→ Suscripción ACTIVE
     ↓
   FAILED ─→ Suscripción PAST_DUE
     ↓
REFUNDED (futuro)
     ↓
CANCELLED (futuro)
```

---

## Eventos de Dominio

### PaymentCompletedEvent
```typescript
// Se publica cuando el webhook de Culqi confirma pago exitoso
new PaymentCompletedEvent(
  transactionId,      // "txn_abc123"
  userId,             // "usr_xyz"
  subscriptionId,     // "sub_123" (puede ser null)
  amountCents         // 9900
)

// Manejador: PaymentCompletedEventHandler
// Acción: Actualizar suscripción a ACTIVE
```

### PaymentFailedEvent
```typescript
// Se publica cuando el webhook de Culqi reporta pago rechazado
new PaymentFailedEvent(
  transactionId,      // "txn_abc123"
  userId,             // "usr_xyz"
  errorMessage        // "Tarjeta rechazada por banco"
)

// Manejador: PaymentFailedEventHandler
// Acción: Actualizar suscripción a PAST_DUE
```

---

## Testing

### Tests E2E (con Culqi Sandbox)

**Propósito:** Validar integración real antes de producción

**Archivos:**
- `test/e2e/payments.e2e-spec.ts` - Tests completos y documentados
- `jest.config.e2e.js` - Configuración de Jest para E2E
- `test/e2e/setup.ts` - Setup y validación de credenciales

**Ejecutar:**
```bash
# Requiere .env.test.local con credenciales de Culqi Sandbox
npm run test:e2e:payments
```

**Qué prueba:**
1. ✅ Inicializar pago sin método guardado
2. ✅ Procesar webhook de pago completado
3. ✅ Procesar webhook de pago fallido
4. ✅ Guardar método de pago
5. ✅ Validar firma de webhook
6. ✅ Eventos de dominio

---

## Checklist Pre-Producción

Antes de hacer deploy a producción:

```bash
[ ] npm run test                      # Tests unitarios/integration
[ ] npm run test:cov                  # Coverage aceptable?
[ ] npm run test:e2e:payments         # E2E con Culqi Sandbox ✅
[ ] Revisar PAYMENT_FLOW.md           # Entender el flujo
[ ] Verificar .env.production         # Credenciales de Culqi LIVE
[ ] Prueba manual en Sandbox          # Completa un pago real
[ ] Deploy a producción
```

---

## Próximas Mejoras

- [ ] Reintentos automáticos para pagos fallidos
- [ ] Cobro recurrente automático (renovación)
- [ ] Reembolsos parciales/totales
- [ ] Cancelación con reembolso prorrateado
- [ ] Soporte para Niubiz (otro proveedor peruano)
- [ ] Soporte para Stripe (global)
- [ ] Dashboard de pagos (admin)

---

## Documentación Relacionada

- 📖 `PAYMENT_FLOW.md` - Flujo detallado con diagramas
- 📖 `E2E_PAYMENTS_GUIDE.md` - Cómo ejecutar tests E2E
- 📖 `test/e2e/payments.e2e-spec.ts` - Tests documentados paso a paso

---

## Contacto/Soporte

Para preguntas sobre:
- **Integración con Culqi:** Ver `PAYMENT_FLOW.md`
- **Cómo ejecutar tests:** Ver `E2E_PAYMENTS_GUIDE.md`
- **Detalles técnicos:** Ver código en `src/modules/payments/`
