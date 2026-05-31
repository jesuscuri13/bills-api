# Correos transaccionales — Aura Finance

Referencia de todos los correos que envía el sistema. Útil para configurar dominios en Resend, revisar plantillas y saber qué variables de entorno se requieren.

---

## Variables de entorno relacionadas

| Variable | Descripción | Ejemplo |
|---|---|---|
| `RESEND_API_KEY` | API key de Resend para envío | `re_...` |
| `WEBAUTHN_RP_ID` | Dominio del remitente (`noreply@<dominio>`) | `chocolatestambopata.com` |
| `FRONTEND_URL` | URL base del frontend para los links en los correos | `https://app.chocolatestambopata.com` |
| `SUPPORT_EMAIL` | Correo de soporte al cliente | `support@chocolatestambopata.com` |

> El remitente siempre es `noreply@<WEBAUTHN_RP_ID>`. En local (`WEBAUTHN_RP_ID=localhost`) se usa `noreply@resend.dev` automáticamente.

---

## Correos enviados

### 1. Código OTP — inicio de sesión

| Campo | Valor |
|---|---|
| **Asunto** | `Tu código de acceso — Aura Finance` |
| **Cuándo** | `POST /auth/send-otp` con email activo |
| **Contenido** | Código de 6 dígitos, válido 10 minutos |
| **Links** | Ninguno |

---

### 2. Ya tienes una cuenta

| Campo | Valor |
|---|---|
| **Asunto** | `Ya tienes una cuenta en Aura Finance` |
| **Cuándo** | `POST /auth/register` con email que ya existe en el sistema (activo, inactivo o soft-deleted) |
| **Contenido** | Aviso de intento de registro duplicado |
| **Links** | `→ FRONTEND_URL/auth/login` — botón "Iniciar sesión" |

> Anti-enumeración: el endpoint siempre devuelve 201. Este correo va al dueño del email para que sepa que alguien (probablemente él mismo) intentó registrarse.

---

### 3. Invitación a registrarse

| Campo | Valor |
|---|---|
| **Asunto** | `Intento de acceso a tu cuenta — Aura Finance` |
| **Cuándo** | `POST /auth/send-otp` con email que nunca fue registrado |
| **Contenido** | Aviso de intento de login sin cuenta |
| **Links** | `→ FRONTEND_URL/auth/register` — botón "Crear cuenta" |

> Anti-enumeración: el endpoint siempre devuelve 200. El destinatario sabe que alguien usó su email sin que el sistema confirme si existe o no.

---

### 4. Cuenta no disponible

| Campo | Valor |
|---|---|
| **Asunto** | `Tu cuenta no está disponible — Aura Finance` |
| **Cuándo** | `POST /auth/send-otp` con email que existe pero está inactivo (`isActive=false`) o eliminado (`deletedAt!=null`) |
| **Contenido** | Aviso de cuenta no accesible |
| **Links** | `mailto:SUPPORT_EMAIL` — botón "Contactar soporte" · `→ FRONTEND_URL/auth/register` — link "Crear cuenta nueva" |

---

## Resumen de comportamiento anti-enumeración

Ningún endpoint de auth revela por código HTTP si un email está registrado o no. Todo es 200/201. El único canal de información es el correo que llega al dueño del email.

| Estado de la cuenta | `POST /auth/register` | `POST /auth/send-otp` |
|---|---|---|
| Activa (`deletedAt=null, isActive=1`) | Correo #2 "ya tienes cuenta" | Correo #1 OTP |
| Desactivada (`deletedAt=null, isActive=0`) | Correo #2 "ya tienes cuenta" | Correo #4 "cuenta no disponible" |
| Eliminada (`deletedAt!=null`) | Crea cuenta nueva (libera el email) | Correo #4 "cuenta no disponible" |
| Nunca registrada | Crea la cuenta, devuelve `UserDto` | Correo #3 "invitación a registrarse" |

> **Re-registro tras eliminación:** Cuando el email pertenece a una cuenta soft-deleted, el sistema guarda un registro en `deleted_users_audit` (con email, nombre y fecha de eliminación en texto plano) y anonimiza el email del registro viejo (`deleted_{id}@deleted.invalid`) para liberar la constraint única. Luego crea la cuenta nueva normalmente. El historial de la cuenta anterior queda en la tabla de auditoría.
