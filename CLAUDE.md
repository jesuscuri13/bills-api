# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Reglas obligatorias

**NUNCA leer archivos `.env`, `.env.*`, ni ningún archivo que contenga credenciales sin avisar primero al usuario y esperar confirmación explícita.** Esto incluye `.env`, `.env.local`, `.env.test`, `.env.production`, y similares.

---

## Commands

```bash
# Dev
npm run start:dev          # watch mode (port 3000)
npm run build              # compile to dist/
npm run lint               # eslint --fix
npm run format             # prettier --write

# Database
npm run db:migrate         # prisma migrate deploy
npm run db:seed            # seed currencies, institutions, plan configs
npm run db:setup           # migrate + seed

# Tests — require .env.test (separate DB)
npm test                   # unit tests (auto-resets test DB first)
npm run test:watch         # unit watch
npm run test:cov           # coverage
npm run test:e2e           # e2e (sequential, maxWorkers=1)
npm run test:e2e:payments  # payments e2e only

# Run single test file
cross-env NODE_ENV=test dotenv -e .env.test jest path/to/file.spec.ts
```

**Test DB setup:** `npm test` runs `scripts/setup-test-db.ts` first — does `prisma db push --force-reset` + seed on the `.env.test` database. Destructive; test DB only.

---

## Path Aliases

```
@common/*  →  src/common/*
@modules/* →  src/modules/*
```

---

## Key Utilities

- **`generateId()`** — `src/common/utils/id-generator.ts` — single ID generator used across all modules. 49 cross-module edges in the graph. Never use `uuid` directly in domain code.

---

## Bills API — arquitectura y contrato

Guía de contexto para sesiones de Claude Code. Documenta arquitectura, decisiones de diseño y el contrato completo de la API para uso del frontend.

---

## Proyecto

API REST para una app de finanzas personales multi-cuenta y multi-moneda orientada al mercado LatAm (foco inicial: Perú). Los usuarios gestionan cuentas bancarias, tarjetas de crédito, billeteras digitales y efectivo; registran transacciones con categorías y contactos; y tienen acceso a reportes y exportación según su plan de suscripción.

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Framework | NestJS (Node.js) |
| ORM | Prisma |
| Base de datos | MariaDB (MySQL) |
| Arquitectura | DDD + CQRS + Hexagonal (puertos y adaptadores) |
| Autenticación | JWT (Bearer token) + Refresh Token |
| Validación | class-validator + ValidationPipe global |
| Email | Resend SDK |
| Passkeys | @simplewebauthn/server |
| TOTP | otplib |
| Archivos estáticos | `uploads/` servido en `/uploads` |

**Puerto:** `3000` (configurable con `PORT` env var)
**URL local:** `http://localhost:3000`

---

## Arquitectura

### Estructura de módulos

```
src/modules/{módulo}/
  domain/
    entities/          — Entidades de dominio (sin dependencias externas)
    value-objects/     — Value objects tipados
    exceptions/        — Excepciones de dominio
    repositories/      — Interfaces (contratos) de repositorios
    events/            — Eventos de dominio
  application/
    commands/          — Comandos CQRS (escritura)
    queries/           — Queries CQRS (lectura)
    dto/               — Data Transfer Objects de respuesta
    mappers/           — Conversión entity → DTO
  infrastructure/
    repositories/      — Implementaciones con Prisma
  interface/
    dto/               — DTOs de request (validados con class-validator)
    controllers/       — Controllers HTTP
    filters/           — Exception filters por módulo
    guards/            — Guards de autenticación/autorización
    decorators/        — Decoradores custom (@CurrentUser)
```

### Decisiones de diseño globales

**Soft-delete:** Ninguna tabla usa DELETE físico. Todas tienen `deleted_at` nullable. Los repositorios filtran `WHERE deleted_at IS NULL` por defecto.

**Montos como enteros:** Todos los montos viajan en la API como enteros en la unidad mínima de la moneda (centavos para PEN/USD). `100` = S/.1.00 o $1.00.

**Balances guardados:** `current_balance` de una cuenta se actualiza atómicamente con cada transacción. No se recalcula sumando el historial en runtime.

**Transacciones inmutables (Ghost Edit):** No existe un UPDATE de transacción. Corregir una transacción crea internamente: (1) la transacción original queda `isHidden: true`, (2) se crea una reversión oculta que deshace los balances, (3) se crea la nueva transacción corregida. El frontend usa `PATCH /:transactionId` y recibe la nueva transacción con nuevo `id`. Las originales ocultas no aparecen en reportes ni en el listado.

**Permisos en workspaces:**

| Rol | Puede |
|-----|-------|
| `OWNER` | Todo: archivar, eliminar, gestionar miembros, settings |
| `ADMIN` | Invitar/remover miembros, archivar contenido, crear/editar, settings |
| `MEMBER` | Crear y editar transacciones, cuentas, categorías, contactos |
| `VIEWER` | Solo lectura |

**Límites de plan:** Los límites (max cuentas, max miembros, features) se verifican contra la suscripción del OWNER del workspace, no del usuario que hace la request.

---

## Variables de entorno requeridas

```env
DATABASE_URL="mysql://user:pass@localhost:3306/db_bills"
JWT_SECRET="secret-seguro"
CULQI_API_KEY="pk_test_..."
CULQI_PUBLISHABLE_KEY="pk_test_..."
CULQI_WEBHOOK_SECRET="whsec_test_..."
FRONTEND_URL="http://localhost:4200"
RESEND_API_KEY="re_..."              # API key de Resend para envío de email
RESEND_FROM="admin@tudominio.com"    # Dirección remitente (dominio verificado en Resend)
WEBAUTHN_RP_ID="localhost"           # Dominio del relying party (sin protocolo)
WEBAUTHN_RP_NAME="Aura Finance"      # Nombre mostrado en el autenticador
```

---

## Autenticación — flujos disponibles

El flujo **recomendado** es passwordless (OTP o Passkey). La contraseña es opcional.

### Flujo principal: OTP por email (passwordless)
```
POST /auth/register   { email, name }   →  201 UserDto  ← envía OTP automáticamente al registrar
POST /auth/verify-otp { email, code }   →  201 SessionDto
```
> `send-otp` no es necesario en el registro — el OTP se envía solo. Úsalo solo para reenviar el código si el usuario no lo recibió.

### Flujo alternativo: Passkey / WebAuthn
```
POST /auth/passkeys/authenticate/start   { email? }   →  200 PublicKeyCredentialRequestOptionsJSON
POST /auth/passkeys/authenticate/finish  { response }  →  201 SessionDto
```

### Flujo opcional: Password
Solo disponible si el usuario registró contraseña.
```
POST /auth/register  { email, name, password }  →  201 UserDto
POST /auth/login     { email, password }         →  201 SessionDto
                                                    ó 201 { requiresTwoFactor: true }  ← si 2FA activo
```

### Flujo 2FA (TOTP — cuando requiresTwoFactor: true)
El `accessToken` recibido en el login con password es un **token temporal** (5 min):
```
POST /auth/2fa/verify  { tempToken, code }  →  201 SessionDto (sesión completa)
```

### Gestión de sesión
```
POST /auth/refresh  { refreshToken }  →  200 SessionDto  ← rota el token, invalida el anterior
POST /auth/logout   { refreshToken }  →  204
```

### Tipo `SessionDto` (respuesta de todos los flujos de login)
```typescript
{
  accessToken: string;        // JWT, 24h, añadir a Authorization: Bearer
  refreshToken: string;       // Opaco, 30 días, rotar en cada uso
  userId: string;
  email: string;
  name: string;
  requiresTwoFactor?: boolean; // true = accessToken es temporal, ir a /auth/2fa/verify
}
```

---

## Módulos y endpoints

> **Convención:** Todos los endpoints requieren `Authorization: Bearer {accessToken}` salvo que se indique lo contrario.
> Los workspaces funcionan como tenant — la mayoría de recursos viven bajo `/workspaces/:workspaceId/`.

---

### AUTH `/auth`

#### `POST /auth/register` — público
```typescript
// Request
{ email: string; name: string; password?: string }
// Response 201: UserDto  ← SIEMPRE 201, nunca 409
//
// Casos internos (el frontend no puede distinguirlos por HTTP):
//   • Email nuevo                       → crea la cuenta, envía OTP
//   • Email soft-deleted                → libera el email (auditoría), crea cuenta nueva, envía OTP
//   • Email activo (isActive=true)      → envía OTP nuevo (resend implícito)
//   • Email suspendido (isActive=false) → envía email "cuenta no disponible, contacta soporte"
//                                         devuelve UserDto ficticio (sin OTP)
//
// El frontend siempre debe redirigir a la pantalla de verify-otp tras recibir 201.
// Si el usuario no recibió el código, send-otp permite reenviar explícitamente.
// Si no se envía password, el usuario solo puede autenticarse via OTP o Passkey.
```

#### `POST /auth/login` — público
```typescript
// Request
{ email: string; password: string }
// Response 201: SessionDto
// Si el usuario tiene 2FA activo: requiresTwoFactor: true, accessToken es temporal (5 min)
```

#### `GET /auth/me`
```typescript
// Response 200: UserDto
```

#### `POST /auth/refresh` — público
```typescript
// Request
{ refreshToken: string }
// Response 200: SessionDto (nuevo par de tokens — el anterior queda invalidado)
```

#### `POST /auth/logout`
```typescript
// Request
{ refreshToken: string }
// Response 204
```

#### `POST /auth/send-otp` — público
```typescript
// Request
{ email: string }
// Response 200: { message: string }  ← SIEMPRE 200, nunca 404
//
// Casos internos (el frontend no puede distinguirlos por HTTP):
//   • Email activo           → envía código OTP de 6 dígitos (válido 10 min)
//   • Email nunca registrado → envía email con link a /auth/register
//   • Email eliminado/
//     inactivo               → envía email "tu cuenta no está disponible, contacta soporte"
//
// El frontend debe mostrar siempre "revisa tu correo" sin ramificar por el resultado.
```

#### `POST /auth/verify-otp` — público
```typescript
// Request
{ email: string; code: string }
// Response 200: SessionDto
```

#### `POST /auth/2fa/setup`
Genera el secreto TOTP y lo almacena. Retorna URI para QR.
```typescript
// Response 200
{ otpAuthUri: string }  // otpauth://totp/... — renderizar como QR
```

#### `POST /auth/2fa/enable`
Confirma el setup verificando el primer código del autenticador.
```typescript
// Request
{ code: string }  // 6 dígitos del autenticador
// Response 204
```

#### `POST /auth/2fa/disable`
```typescript
// Request
{ code: string }
// Response 204
```

#### `POST /auth/2fa/verify` — público
Completa el login cuando `requiresTwoFactor: true`.
```typescript
// Request
{ tempToken: string; code: string }
// Response 200: SessionDto (sesión completa con refreshToken real)
```

#### `POST /auth/passkeys/register/start`
```typescript
// Response 200: PublicKeyCredentialCreationOptionsJSON
```

#### `POST /auth/passkeys/register/finish`
```typescript
// Request
{ response: RegistrationResponseJSON; name?: string }
// Response 201: { id: string; name: string | null; createdAt: Date }
```

#### `POST /auth/passkeys/authenticate/start` — público
```typescript
// Request
{ email?: string }  // sin email = discoverable credential (el autenticador elige)
// Response 200: PublicKeyCredentialRequestOptionsJSON
```

#### `POST /auth/passkeys/authenticate/finish` — público
```typescript
// Request
{ response: AuthenticationResponseJSON }
// Response 200: SessionDto
```

#### `GET /auth/passkeys`
```typescript
// Response 200
Array<{ id: string; name: string | null; deviceType: string; backedUp: boolean; createdAt: Date; lastUsedAt: Date | null }>
```

#### `DELETE /auth/passkeys/:passkeyId` — 204

---

### PROFILE `/profile`

#### `GET /profile`
Retorna `UserDto`.

#### `PATCH /profile`
```typescript
// Request (todos opcionales)
{ name?: string; avatarColor?: string | null }
// Response: UserDto
```

#### `POST /profile/avatar` — multipart/form-data
```typescript
// Form field: file (image/jpeg | image/png | image/webp, max 5 MB)
// Response: UserDto
// Imagen disponible en: GET /uploads/{filename}
```

#### `DELETE /profile/avatar`
```typescript
// Response: UserDto
```

#### `PATCH /profile/password` — 204
```typescript
// Request
{ currentPassword: string; newPassword: string }
```

### Tipo `UserDto`
```typescript
{
  id: string; email: string; name: string;
  avatarUrl: string | null; avatarColor: string | null;
  isActive: boolean; createdAt: Date;
}
```

---

### WORKSPACES `/workspaces`

### Tipo `WorkspaceDto`
```typescript
{
  id: string; name: string; currency: string;
  description?: string; isActive: boolean;
  weekendMultiplier: number;       // default 1.0 — multiplica días fines de semana en Safe to Spend y budget diario
  monthlyBudgetCents: number | null; // null = sin presupuesto mensual configurado
  setupCompletedAt: string | null;  // ISO date — null = el frontend debe mostrar wizard de onboarding
  createdAt: Date; updatedAt: Date;
}
```

#### `POST /workspaces`
```typescript
// Request
{ name: string; description?: string; currency?: string /* default "USD" */ }
// Response 201: WorkspaceDto
```

#### `GET /workspaces`
```typescript
// Response: WorkspaceDto[]
```

#### `GET /workspaces/:workspaceId`
```typescript
// Response: WorkspaceDto
```

#### `PATCH /workspaces/:workspaceId/rename`
Solo OWNER.
```typescript
// Request
{ name: string }
// Response: WorkspaceDto
```

#### `PATCH /workspaces/:workspaceId/settings`
Requiere rol `ADMIN+`. Todos los campos son opcionales — se actualiza solo lo que se envía.
```typescript
// Request
{
  weekendMultiplier?: number;   // rango 1.0–3.0; ej: 1.5 = gasta 50% más en fines de semana
  monthlyBudgetCents?: number | null;  // null = eliminar presupuesto mensual
}
// Response: WorkspaceDto
```

#### `GET /workspaces/:workspaceId/budget/status`
Devuelve métricas del presupuesto mensual. Retorna `null` si el workspace no tiene `monthlyBudgetCents` configurado.
El `dailyBudgetCents` pondera fines de semana según `weekendMultiplier` del workspace.
```typescript
// Query params
{ date?: string }  // YYYY-MM-DD — fecha local del usuario. Sin este param usa fecha UTC del servidor.
// Response 200: BudgetStatusDto | null
{
  monthlyBudgetCents: number;
  spentThisMonthCents: number;
  remainingMonthCents: number;
  dailyBudgetCents: number;      // presupuesto del día solicitado (pondera weekendMultiplier)
  spentTodayCents: number;
  deltaToday: number;            // spentToday - dailyBudget (positivo = pasado el límite)
  spentYesterdayCents: number;
  deltaYesterday: number;        // spentYesterday - dailyBudgetYesterday
  projectedMonthlyCents: number; // proyección al ritmo actual
  percentUsed: number;           // porcentaje del presupuesto mensual consumido
  daysInMonth: number;
  dayOfMonth: number;
}
```

#### `POST /workspaces/:workspaceId/setup-complete`
Marca el workspace como onboarding completo. Sin body. Requiere rol `MEMBER+`.
El frontend llama esto al terminar (o saltar) el wizard de creación de cuentas.
```typescript
// Request: (vacío)
// Response 200: WorkspaceDto (con setupCompletedAt: <ISO date>)
```

#### `GET /workspaces/:workspaceId/members`
```typescript
// Response
Array<{ id: string; userId: string; name: string; email: string; role: WorkspaceRole; joinedAt: Date }>
```

#### `PATCH /workspaces/:workspaceId/members/:memberId/role`
```typescript
// Request
{ role: "ADMIN" | "MEMBER" | "VIEWER" }
// Response: WorkspaceMemberDto
```

#### `DELETE /workspaces/:workspaceId/members/:memberId` — 204

---

### INVITACIONES `/workspaces/:workspaceId/invitations` y `/invitations`

#### `POST /workspaces/:workspaceId/invitations`
Solo OWNER o ADMIN. Requiere plan con `canInviteMembers`.
```typescript
// Request
{ email: string; role?: "MEMBER" | "VIEWER" }
// Response 201: { id, workspaceId, email, role, status: "PENDING", expiresAt, createdAt }
```

#### `GET /workspaces/:workspaceId/invitations`
```typescript
// Response: InvitationDto[]
```

#### `DELETE /workspaces/:workspaceId/invitations/:invitationId` — 204

#### `POST /invitations/:token/accept`
```typescript
// Response: InvitationDto
```

#### `POST /invitations/:token/decline`
```typescript
// Response: InvitationDto
```

---

### SUSCRIPCIONES `/subscriptions`

#### `GET /subscriptions/me`
```typescript
// Response
{
  id: string; userId: string;
  plan: "FREE" | "BASIC" | "PRO";
  status: "TRIAL" | "ACTIVE" | "PAST_DUE" | "CANCELLED" | "EXPIRED";
  trialEndsAt: Date | null; currentPeriodStart: Date | null; currentPeriodEnd: Date | null;
  cancelledAt: Date | null; createdAt: Date; updatedAt: Date;
}
```

#### `GET /subscriptions/plans` — público
```typescript
// Response: PlanConfig[]
{
  plan: string; displayName: string;
  monthlyPriceCents: number; yearlyPriceCents: number;
  maxWorkspaces: number;             // -1 = sin límite
  maxMembersPerWorkspace: number; maxAccountsPerWorkspace: number;
  historyMonths: number;             // -1 = todo el historial
  canExportData: boolean; canUseRecurring: boolean; canInviteMembers: boolean;
  canViewReports: boolean; canManageContacts: boolean;
}[]
```

#### `POST /subscriptions/request-upgrade`
```typescript
// Request
{ planId: "BASIC" | "PRO"; referenceCode?: string; bankName?: string }
```

---

### PAGOS `/payments`

#### `POST /payments/initialize`
```typescript
// Request
{ planId: "BASIC" | "PRO"; paymentMethodId?: string }
```

#### `POST /payments/webhook/culqi` — sin auth
Header requerido: `x-culqi-signature`

#### `POST /payments/admin/confirm-manual/:transactionId`
```typescript
// Request
{ approved: boolean; notes?: string }
```

#### `GET /payments/methods`
#### `POST /payments/methods`
```typescript
// Request
{ token: string; provider: "CULQI" | "NIUBIZ" | "MANUAL"; cardLast4?: string; cardBrand?: string; phoneNumber?: string }
```

---

### CUENTAS `/workspaces/:workspaceId/accounts`

Tipos válidos: `CASH | BANK_CHECKING | BANK_SAVINGS | CREDIT_CARD | DIGITAL_WALLET | INVESTMENT | OTHER`

#### `POST /workspaces/:workspaceId/accounts`
Requiere rol `MEMBER+`.
```typescript
// Request
{
  name: string; type: string; currencyCode: string;
  initialBalanceCents: number; institutionId?: string;
  creditLimitCents?: number; accountNumber?: string;
  color?: string; icon?: string; sortOrder?: number;
}
// Response 201: AccountDto
```

#### `GET /workspaces/:workspaceId/accounts`
```typescript
// Response: AccountDto[]  (orden: sortOrder, luego createdAt)
```

#### `GET /workspaces/:workspaceId/accounts/:accountId`
```typescript
// Response: AccountDto
```

#### `PATCH /workspaces/:workspaceId/accounts/:accountId`
```typescript
// Request
{ name: string; color?: string | null; icon?: string | null; accountNumber?: string | null }
// Response: AccountDto
```

#### `DELETE /workspaces/:workspaceId/accounts/:accountId`
Archiva. Requiere rol `ADMIN+`.
```typescript
// Response: AccountDto (isActive: false)
```

### Tipo `AccountDto`
```typescript
{
  id: string; workspaceId: string; name: string; type: string; currencyCode: string;
  institutionId: string | null; initialBalanceCents: number; currentBalanceCents: number;
  creditLimitCents: number | null;
  availableCreditCents: number | null;  // solo CREDIT_CARD: creditLimit + currentBalance
  accountNumber: string | null; color: string | null; icon: string | null;
  sortOrder: number; isActive: boolean; createdAt: Date; updatedAt: Date;
}
```

---

### CATEGORÍAS `/workspaces/:workspaceId/categories`

> **Seed automático:** Al crear un workspace (`POST /workspaces`), la API debe sembrar automáticamente un conjunto de categorías predeterminadas adaptadas al mercado peruano. Estas deben cubrir al menos:
>
> **Gastos (EXPENSE):** Alimentación, Transporte, Servicios (luz, agua, internet), Salud, Educación, Ropa, Entretenimiento, Hogar, Restaurantes, Otros gastos.
>
> **Ingresos (INCOME):** Sueldo, Freelance / Honorarios, Alquiler cobrado, Intereses, Otros ingresos.
>
> Las categorías predeterminadas deben tener `isSystem: true` y no pueden ser eliminadas por el usuario. El frontend ya muestra la lista vacía con un botón "Nueva categoría" para que el usuario pueda agregar las suyas.

#### `GET /workspaces/:workspaceId/categories/groups`
#### `POST /workspaces/:workspaceId/categories/groups`
```typescript
// Request
{ name: string; isIncome: boolean; color?: string; sortOrder?: number }
```

#### `PATCH /workspaces/:workspaceId/categories/groups/:groupId`
```typescript
// Request
{ name: string; color?: string | null }
```

#### `POST /workspaces/:workspaceId/categories`
```typescript
// Request
{ name: string; type: string; groupId?: string; icon?: string; color?: string; sortOrder?: number }
```

#### `PATCH /workspaces/:workspaceId/categories/:categoryId`
```typescript
// Request
{ name: string; groupId?: string | null; icon?: string | null; color?: string | null }
```

#### `DELETE /workspaces/:workspaceId/categories/:categoryId`
Archiva. Requiere rol `ADMIN+`. No aplica a `isSystem: true`.

---

### CONTACTOS `/workspaces/:workspaceId/contacts`

Balance positivo = nos deben. Balance negativo = les debemos.

#### `POST /workspaces/:workspaceId/contacts`
```typescript
// Request
{ name: string; notes?: string }
// Response 201: ContactDto
```

#### `GET /workspaces/:workspaceId/contacts`
#### `GET /workspaces/:workspaceId/contacts/:contactId`
#### `PATCH /workspaces/:workspaceId/contacts/:contactId`
```typescript
// Request
{ name: string; notes?: string | null }
```

#### `DELETE /workspaces/:workspaceId/contacts/:contactId`
Archiva. Requiere rol `ADMIN+`.

---

### TRANSACCIONES `/workspaces/:workspaceId/transactions`

Tipos válidos: `EXPENSE | INCOME | TRANSFER | LOAN_GIVEN | LOAN_RECEIVED | LOAN_REPAYMENT | DEBT_REPAYMENT`

**Ghost Edit:** Las transacciones no se modifican directamente. `PATCH /:transactionId` crea internamente una reversión oculta y devuelve una nueva transacción corregida con nuevo `id`. El historial de cuentas permanece consistente.

#### `POST /workspaces/:workspaceId/transactions`
Requiere rol `MEMBER+`.
```typescript
// Request
{
  date: string;           // "2026-05-03"
  description: string; type: string; amountCents: number;
  accountId: string;
  comment?: string; categoryId?: string;
  contactId?: string;     // requerido para LOAN_*
  toAccountId?: string;   // requerido para TRANSFER
}
// Response 201: TransactionDto
```

#### `PATCH /workspaces/:workspaceId/transactions/:transactionId`
Ghost Edit. Requiere rol `MEMBER+`.
```typescript
// Request (campos a corregir, todos opcionales)
{
  date?: string; description?: string; amountCents?: number;
  categoryId?: string | null; contactId?: string | null; comment?: string | null;
  accountId?: string; toAccountId?: string | null;
}
// Response 200: TransactionDto (nueva transacción corregida con nuevo id)
```

#### `GET /workspaces/:workspaceId/transactions`
```typescript
// Query params (todos opcionales)
{
  accountId?: string; categoryId?: string; contactId?: string; type?: string;
  dateFrom?: string; dateTo?: string;
  limit?: number;         // default 50
  offset?: number;
  includeHidden?: boolean; // default false; solo OWNER/ADMIN puede usar true
}
// Response: TransactionDto[]
```

#### `GET /workspaces/:workspaceId/transactions/suggestions`
Sugiere categorías y contactos basado en el historial reciente (últimos 30 días).
```typescript
// Response 200
{
  categories: Array<{ id: string; name: string; count: number }>;  // top 5
  contacts:   Array<{ id: string; name: string; count: number }>;  // top 5
}
```

#### `GET /workspaces/:workspaceId/transactions/:transactionId`
```typescript
// Response: TransactionDto
```

#### `DELETE /workspaces/:workspaceId/transactions/:transactionId` — 204
Requiere rol `ADMIN+`. Revierte balances.

### Tipo `TransactionDto`
```typescript
{
  id: string; workspaceId: string; date: Date;
  description: string; comment: string | null; type: string; amountCents: number;
  categoryId: string | null; contactId: string | null; createdById: string;
  isReconciled: boolean;
  reversalOfId: string | null;  // id de la transacción original que corrige (ghost edit)
  isHidden: boolean;            // true = reversión interna, no mostrar al usuario
  entries: Array<{
    id: string; accountId: string; amountCents: number;
    runningBalanceCents: number;  // saldo de la cuenta tras esta transacción
  }>;
  createdAt: Date; updatedAt: Date;
}
```

---

### TRANSACCIONES RECURRENTES `/workspaces/:workspaceId/recurring`

Disponible en planes con `canUseRecurring: true`.
Frecuencias: `DAILY | WEEKLY | BIWEEKLY | MONTHLY | YEARLY`

#### `POST /workspaces/:workspaceId/recurring`
Requiere rol `MEMBER+`.
```typescript
// Request
{
  description: string; type: string; amountCents: number; accountId: string;
  frequency: string; interval: number; startDate: string;
  toAccountId?: string; categoryId?: string; contactId?: string; endDate?: string;
}
// Response 201: RecurringTransactionDto
```

#### `GET /workspaces/:workspaceId/recurring`
#### `GET /workspaces/:workspaceId/recurring/:recurringId`
#### `PATCH /workspaces/:workspaceId/recurring/:recurringId`
```typescript
// Request (todos opcionales)
{ description?: string; amountCents?: number; categoryId?: string | null; contactId?: string | null; endDate?: string | null; isActive?: boolean }
```

#### `DELETE /workspaces/:workspaceId/recurring/:recurringId` — 204
Requiere rol `ADMIN+`.

---

### MILESTONES `/workspaces/:workspaceId/milestones`

Gastos planeados futuros que se descuentan del Safe to Spend.

#### `POST /workspaces/:workspaceId/milestones`
Requiere rol `MEMBER+`.
```typescript
// Request
{
  description: string;
  amountCents: number;
  targetDate: string;        // "2026-06-15"
  accountId?: string;        // cuenta asociada (opcional)
  categoryId?: string;
}
// Response 201: MilestoneDto
```

#### `GET /workspaces/:workspaceId/milestones`
```typescript
// Response: MilestoneDto[]  (orden por targetDate asc)
```

#### `PATCH /workspaces/:workspaceId/milestones/:milestoneId`
Requiere rol `MEMBER+`.
```typescript
// Request (todos opcionales)
{
  description?: string; amountCents?: number; targetDate?: string;
  accountId?: string | null; categoryId?: string | null;
  isPaid?: boolean;
}
// Response: MilestoneDto
```

#### `DELETE /workspaces/:workspaceId/milestones/:milestoneId` — 204
Requiere rol `ADMIN+`.

### Tipo `MilestoneDto`
```typescript
{
  id: string; workspaceId: string;
  description: string; amountCents: number; targetDate: Date;
  accountId: string | null; categoryId: string | null; createdById: string;
  isPaid: boolean; paidAt: Date | null;
  createdAt: Date; updatedAt: Date;
}
```

---

### SAFE TO SPEND `/workspaces/:workspaceId/safe-to-spend`

Calcula cuánto puede gastar el usuario por día hasta fin de mes, descontando milestones pendientes del mes actual y ponderando fines de semana según `weekendMultiplier`.

**Fórmula:** `dailyAllowance = (totalBalance - pendingMilestones) / weightedRemainingDays`

#### `GET /workspaces/:workspaceId/safe-to-spend`
```typescript
// Response 200
{
  dailyAllowanceCents: number;      // cuánto gastar por día (resultado final)
  currentBalanceCents: number;      // suma de saldos de cuentas activas
  pendingMilestonesCents: number;   // suma de milestones sin pagar del mes actual
  availableBalanceCents: number;    // currentBalance - pendingMilestones
  remainingDays: number;            // días calendario restantes en el mes
  weightedRemainingDays: number;    // días ponderados (fds × weekendMultiplier)
  baseCurrency: string;             // moneda del workspace
}
```

---

### SNAPSHOTS (historial de saldos)

#### `GET /workspaces/:workspaceId/snapshots`
```typescript
// Query: from=2026-01-01&to=2026-05-03  (requeridos)
// Response
Array<{ id: string; workspaceId: string; date: string; totalBalanceCents: number; dailyDiffCents: number; estimatedTotalCents: number | null; createdAt: string }>
```

#### `GET /workspaces/:workspaceId/accounts/:accountId/balance-history`
```typescript
// Query: from=2026-01-01&to=2026-05-03  (requeridos)
// Response
Array<{ id: string; accountId: string; date: string; balanceCents: number; createdAt: string }>
```

---

### REPORTES `/workspaces/:workspaceId/reports`

Disponible en planes con `canViewReports: true`.

#### `GET /workspaces/:workspaceId/reports/summary`
```typescript
// Query: from, to  (ISO dates, requeridos)
// Response
{ totalIncomeCents: number; totalExpenseCents: number; netCents: number; from: string; to: string }
```

#### `GET /workspaces/:workspaceId/reports/by-category`
```typescript
// Query: from, to, type? ("EXPENSE" | "INCOME", default "EXPENSE")
// Response
{
  type: string; totalCents: number;
  items: Array<{ categoryId: string | null; categoryName: string; totalCents: number; percentage: number }>;
}
```

#### `GET /workspaces/:workspaceId/reports/balance-trend`
```typescript
// Query: from, to
// Response: Array<{ date: string; totalBalanceCents: number }>
```

#### `GET /workspaces/:workspaceId/reports/net-worth`
Consolida el patrimonio neto convirtiendo todas las cuentas a una moneda base usando las tasas de cambio más recientes disponibles.
```typescript
// Query: baseCurrency  (default "USD")
// Response
{
  baseCurrency: string;
  totalCents: number;    // total convertido a baseCurrency
  ratesDate: string;     // fecha de la tasa más antigua usada
  breakdown: Array<{
    currency: string;
    balanceCents: number;      // saldo original en esa moneda
    convertedCents: number;    // convertido a baseCurrency (0 si no hay tasa)
    exchangeRate: number | null; // tasa usada (null = misma moneda o sin tasa disponible)
  }>;
}
```

---

### EXPORTACIÓN

Disponible en planes con `canExportData: true`.

#### `GET /workspaces/:workspaceId/export/transactions`
```typescript
// Query: from, to  (ISO dates, requeridos)
// Response: archivo CSV
// Headers: Content-Type: text/csv; Content-Disposition: attachment; filename="transactions-{from}-{to}.csv"
```

---

### AUDIT LOGS

Registro de actividad de usuarios. Los eventos se generan automáticamente por acciones en auth, transacciones y workspaces.

#### `GET /workspaces/:workspaceId/audit-logs`
```typescript
// Query (opcional)
{ limit?: number }  // default 50
// Response: AuditLogDto[]
```

### Tipo `AuditLogDto`
```typescript
{
  id: string;
  userId: string;
  workspaceId: string | null;
  action: string;        // ej: "AUTH_LOGIN", "TRANSACTION_CREATED"
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
```

---

### ADMIN `/admin` — solo usuarios con `role: ADMIN` en tabla `users`

#### `GET /admin/users`
#### `GET /admin/subscriptions`
#### `GET /admin/plans`

#### `PATCH /admin/plans/:plan`
```typescript
// Plan: "FREE" | "BASIC" | "PRO"
// Request (todos opcionales)
{
  monthlyPriceCents?: number; yearlyPriceCents?: number;
  maxWorkspaces?: number; maxMembersPerWorkspace?: number; maxAccountsPerWorkspace?: number;
  canInviteMembers?: boolean; canExportData?: boolean;
  canUseRecurring?: boolean; canViewReports?: boolean; canManageContacts?: boolean;
  displayName?: string;
}
```

#### `GET /admin/audit-logs`
```typescript
// Query (opcional)
{ limit?: number }  // default 50
// Response: AuditLogDto[]
```

#### `POST /subscriptions/admin/override`
Override manual de plan para cualquier usuario. Solo admin.
```typescript
// Request
{ targetUserId: string; planId: "FREE" | "BASIC" | "PRO"; reason: string }
// Response 200: SubscriptionDto
```

#### `GET /admin/exchange-rates`
```typescript
// Query (todos opcionales)
{ from?: string; to?: string; limit?: number /* default 50 */ }
// Response
Array<{ id: string; fromCurrency: string; toCurrency: string; rate: number; date: string; source: string; createdAt: Date }>
```

#### `POST /admin/exchange-rates`
Upsert: si ya existe una tasa para ese par y fecha, la actualiza.
```typescript
// Request
{
  fromCurrency: string;  // "USD"
  toCurrency: string;    // "PEN"
  rate: number;          // 3.72
  date: string;          // "2026-05-05"
  source?: string;       // default "MANUAL"
}
// Response 200: ExchangeRateDto
```

---

## Enums de referencia

```typescript
type AccountType       = "CASH" | "BANK_CHECKING" | "BANK_SAVINGS" | "CREDIT_CARD" | "DIGITAL_WALLET" | "INVESTMENT" | "OTHER";
type TransactionType   = "EXPENSE" | "INCOME" | "TRANSFER" | "LOAN_GIVEN" | "LOAN_RECEIVED" | "LOAN_REPAYMENT" | "DEBT_REPAYMENT";
type CategoryType      = "EXPENSE" | "INCOME" | "TRANSFER" | "LOAN";
type RecurringFrequency = "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
type WorkspaceRole     = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
type SubscriptionPlan  = "FREE" | "BASIC" | "PRO";
type SubscriptionStatus = "TRIAL" | "ACTIVE" | "PAST_DUE" | "CANCELLED" | "EXPIRED";
type PaymentProvider   = "CULQI" | "NIUBIZ" | "MANUAL";
```

---

## Códigos de error comunes

| Código | Significado |
|--------|-------------|
| `400` | Validación fallida (class-validator) o argumento inválido de dominio |
| `401` | Token JWT ausente, inválido o expirado |
| `403` | Sin permisos (no es miembro, rol insuficiente, o feature del plan no disponible) |
| `404` | Recurso no encontrado |
| `409` | Conflicto (usuario ya existe, límite de plan alcanzado) |

---

## Flujo de onboarding

1. `POST /auth/register` → usuario creado + OTP enviado al email, devuelve `UserDto`
2. En el mismo `register`, el handler `UserRegisteredEventHandler` crea atómicamente:
   - `Subscription` plan FREE (status TRIAL)
   - `Workspace` con nombre "Mi Workspace" (`setupCompletedAt: null`)
   - `WorkspaceMember` con rol `OWNER`
   - **NO** se crea ninguna cuenta — eso lo hace el wizard del frontend
3. `POST /auth/verify-otp` → `SessionDto` con `accessToken` y `refreshToken`
4. Frontend lee `GET /workspaces`, detecta `setupCompletedAt: null` y muestra el wizard
5. El usuario crea sus cuentas reales (BCP, Yape, efectivo, etc.) desde el wizard
6. Al finalizar (o saltar) el wizard, frontend llama `POST /workspaces/:workspaceId/setup-complete`
7. A partir de aquí: usuario puede crear más workspaces, transacciones, categorías, etc.

**Nota:** `POST /workspaces` crea workspaces *adicionales*. El primero se crea automáticamente en el paso 2.

---

## Convenciones para el frontend Angular

- **Tokens:** Guardar `accessToken` en memoria (NgRx store) y `refreshToken` en `localStorage`. Renovar automáticamente con `POST /auth/refresh` cuando el servidor devuelva `401`. Al recibir `requiresTwoFactor: true` en el login, redirigir a pantalla TOTP con el `accessToken` temporal.
- **Montos:** Siempre enteros en centavos. Dividir entre `100` para mostrar.
- **Fechas:** La API devuelve ISO strings. Usar `date-fns` o el `Date` pipe de Angular.
- **Workspace activo:** Guardar `workspaceId` en NgRx store. La mayoría de endpoints lo requieren como path param.
- **Paginación de transacciones:** `limit` y `offset`. Default `limit=50`.
- **Archivos estáticos:** `GET http://localhost:3000/uploads/{filename}` devuelve la imagen.
- **Ghost Edit:** Al editar una transacción, el `id` devuelto es diferente al original. Actualizar la referencia local.
- **Safe to Spend:** Llamar al inicio del día o al cargar el dashboard. El `weekendMultiplier` del workspace se configura en `PATCH /workspaces/:id/settings`.
- **Net Worth:** `baseCurrency` por defecto `"USD"`, pero usar la moneda del workspace (`workspace.currency`) para consistencia.
