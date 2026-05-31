# E2E Payments Tests - Guía de Uso

## Propósito

Tests que exploran el **flujo completo de pagos con Culqi Sandbox** bajo demanda. Validan la integración antes de hacer deploy a producción.

**OBLIGATORIO ejecutar antes de cualquier deploy a producción.**

---

## Ejecución Manual

### 1️⃣ Preparar Credenciales de Sandbox

Copia las variables de entorno necesarias (SOLO Culqi Sandbox):

```bash
# .env.test.local (NO COMMITEAR - credenciales privadas)
# ⚠️ IMPORTANTE: Solo usar credenciales de SANDBOX de Culqi
CULQI_API_KEY=sk_test_xxxxxxxxxxxxx          # Del dashboard Culqi (modo test)
CULQI_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx  # Del dashboard Culqi (modo test)
CULQI_WEBHOOK_SECRET=whsec_test_xxxxxxxxxxxxx # Del dashboard Culqi (modo test)
DATABASE_URL=mysql://user:pass@localhost:3306/bills_test
FRONTEND_URL=http://localhost:3000
```

**⚠️ NUNCA usar credenciales de PRODUCCIÓN en tests E2E**

**Obtén credenciales de Sandbox en:**
- https://culqi.com/dashboard → Settings → API Keys
- Asegúrate de estar en modo **TEST** (no producción)
- Las claves empezarán con `sk_test_` (no `sk_live_`)

### 2️⃣ Ejecutar Tests

```bash
# Ejecutar todos los tests E2E
npm run test:e2e:payments

# Ejecutar un test específico
npm run test:e2e:payments -- --testNamePattern="debería retornar checkout URL"

# Ejecutar en modo watch (re-corre al cambiar archivos)
npm run test:e2e:watch

# Con verbose output (ver logs detallados)
npm run test:e2e:payments -- --verbose
```

---

## Qué Prueba Cada Test

### ✅ 1️⃣ Inicializar Pago (Sin Método Guardado)

```
POST /payments/initialize
  ├─ Crear transacción (status: PENDING)
  ├─ Llamar a Culqi API para generar checkout_url
  └─ Verificar que todo se guardó correctamente en BD
```

**Valida:**
- ✓ Response estructura correcta
- ✓ Transacción creada en BD
- ✓ Estado inicial PENDING
- ✓ Monto correcto por plan

### ✅ 2️⃣ Webhook de Pago Completado

```
POST /payments/webhook/culqi (charge.completed)
  ├─ Validar firma HMAC-SHA256
  ├─ Actualizar transacción a COMPLETED
  ├─ Emitir PaymentCompletedEvent
  └─ Suscripción se activa automáticamente
```

**Valida:**
- ✓ Firma válida = procesa webhook
- ✓ Transacción actualizada correctamente
- ✓ Suscripción cambió a ACTIVE
- ✓ Fechas de período correcto

### ✅ 3️⃣ Webhook de Pago Fallido

```
POST /payments/webhook/culqi (charge.failed)
  ├─ Procesar error de Culqi
  ├─ Actualizar transacción a FAILED
  ├─ Emitir PaymentFailedEvent
  └─ Suscripción se marca PAST_DUE
```

**Valida:**
- ✓ Error correctamente registrado
- ✓ Suscripción en período de gracia
- ✓ Usuario debe reintentar pago

### ✅ 4️⃣ Seguridad: Firma Inválida

```
POST /payments/webhook/culqi (con firma falsa)
  └─ Rechazar con 401
```

**Valida:**
- ✓ Webhooks sin firma válida son rechazados

### ✅ 5️⃣ Guardar Método de Pago

```
POST /payments/methods
  ├─ Guardar tarjeta/Yape/Plin
  ├─ Almacenar token de Culqi
  └─ Retornar datos seguros (sin token completo)
```

**Valida:**
- ✓ Método se guarda en BD
- ✓ Token se encripta
- ✓ Puede listarse después

### ✅ 6️⃣ Eventos de Dominio

```
EventBus.publish(PaymentCompletedEvent)
  └─ Suscripción se activa automáticamente
  
EventBus.publish(PaymentFailedEvent)
  └─ Suscripción se marca PAST_DUE
```

**Valida:**
- ✓ Eventos disparan cambios correctos
- ✓ Handlers funcionan correctamente

---

## Output Esperado

Los tests son muy verbosos - te muestran cada paso:

```
✅ Pago inicializado: txn_abc123
🔗 Checkout URL: https://checkout.culqi.com/...

💾 Verificando transacción en BD...
✅ Transacción guardada correctamente
  - Estado: PENDING
  - Monto: según planConfig.monthlyPriceCents (dinámico)
  - Provider: CULQI

📤 Enviando webhook...
✅ Webhook procesado

3️⃣ Verificar suscripción actualizada...
✅ Suscripción ACTIVADA
  - Plan: PRO
  - Estado: ACTIVE
  - Período actual: 27/04/2026 → 27/05/2026
  - Días hasta renovación: 30
```

---

## Troubleshooting

### Error: `CULQI_API_KEY is required`

```bash
# Verificar que .env.test.local existe
ls -la .env.test.local

# O usar .env.test
npm run test:e2e:payments
```

### Error: `Database connection failed`

```bash
# Verificar que la DB de test existe
mysql -u root -p -e "CREATE DATABASE bills_test;"

# O actualizar DATABASE_URL en .env.test.local
```

### Error: `Invalid webhook signature`

- La firma se calcula con `CULQI_WEBHOOK_SECRET`
- El test la calcula automáticamente
- Si hay error, verificar que el secret es correcto

### Los tests son lentos

- Primera ejecución crea la app (normal)
- Luego reutiliza la instancia
- Culqi API puede tardarse 1-2s por request

---

## Flujo Pre-Producción

### 📋 Checklist Antes de Deploy a Producción

```bash
# 1. Ejecutar tests normales
npm run test

# 2. Ejecutar tests E2E con Culqi Sandbox
npm run test:e2e:payments

# 3. Si todo está ✅, hacer el release
npm run build
git push origin main
# ... deployal a producción
```

### 🔄 CI/CD para Pre-Producción

Cuando haces un **release/deploy a producción**, el CI/CD debe correr:

```yaml
# .github/workflows/pre-production-check.yml
name: Pre-Production E2E Tests
on:
  # Se ejecuta cuando se crea un release
  release:
    types: [published]
  # O manualmente antes de deploy
  workflow_dispatch:

jobs:
  e2e-payments:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm install
      - run: npm run test:e2e:payments
    env:
      # Credenciales de Sandbox guardadas en GitHub Secrets
      CULQI_API_KEY: ${{ secrets.CULQI_API_KEY_SANDBOX }}
      CULQI_PUBLISHABLE_KEY: ${{ secrets.CULQI_PUBLISHABLE_KEY_SANDBOX }}
      CULQI_WEBHOOK_SECRET: ${{ secrets.CULQI_WEBHOOK_SECRET_SANDBOX }}
      DATABASE_URL: ${{ secrets.DATABASE_URL_TEST }}
```

**Ventajas:**
- ✅ Valida pagos antes de ir a producción
- ✅ Solo se ejecuta en releases (no ralenta cada push)
- ✅ Credenciales de Sandbox guardadas seguras en GitHub Secrets
- ✅ Si falla → bloquea el deploy

---

## Próximas Mejoras

- [ ] Mock de Culqi para tests más rápidos (sin API real)
- [ ] Reintentos automáticos en webhooks
- [ ] Webhooks para Yape/Plin
- [ ] Cancelación con reembolso
- [ ] Cobro recurrente automático
