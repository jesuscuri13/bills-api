# Arquitectura: Hexagonal + CQRS + DDD + Repository Pattern

## Estructura General

```
src/
├── modules/
│  ├── auth/
│  ├── accounts/
│  ├── transactions/
│  └── ... (cada módulo con estructura hexagonal)
│
├── common/
│  ├── domain/          # Shared domain
│  ├── application/     # Shared app services
│  └── infrastructure/  # Shared adapters
│
└── app.module.ts
```

---

## Estructura por Módulo (Slice Architecture)

```
src/modules/accounts/
│
├── domain/                    # 🏛️ LÓGICA PURA (sin dependencias)
│  ├── entities/
│  │  ├── account.entity.ts   # Entidad con métodos de dominio
│  │  └── account-balance.entity.ts
│  │
│  ├── value-objects/
│  │  ├── account-type.value-object.ts
│  │  ├── currency.value-object.ts
│  │  └── balance.value-object.ts
│  │
│  ├── repositories/           # Interfaces (puertos)
│  │  └── account.repository.ts # interface IAccountRepository { ... }
│  │
│  ├── events/
│  │  ├── account-created.event.ts
│  │  ├── account-updated.event.ts
│  │  └── account-balance-updated.event.ts
│  │
│  └── exceptions/
│     ├── account-not-found.exception.ts
│     ├── insufficient-balance.exception.ts
│     └── invalid-currency.exception.ts
│
├── application/               # 🎯 LÓGICA DE NEGOCIO
│  │
│  ├── commands/
│  │  ├── create-account/
│  │  │  ├── create-account.command.ts
│  │  │  ├── create-account.handler.ts
│  │  │  └── create-account.dto.ts
│  │  │
│  │  ├── update-account/
│  │  │  ├── update-account.command.ts
│  │  │  ├── update-account.handler.ts
│  │  │  └── update-account.dto.ts
│  │  │
│  │  └── delete-account/
│  │     ├── delete-account.command.ts
│  │     └── delete-account.handler.ts
│  │
│  ├── queries/
│  │  ├── get-account/
│  │  │  ├── get-account.query.ts
│  │  │  └── get-account.handler.ts
│  │  │
│  │  ├── get-accounts/
│  │  │  ├── get-accounts.query.ts
│  │  │  └── get-accounts.handler.ts
│  │  │
│  │  └── get-account-balance-history/
│  │     ├── get-account-balance-history.query.ts
│  │     └── get-account-balance-history.handler.ts
│  │
│  ├── services/
│  │  └── account.application.service.ts # Orquesta de dominio
│  │
│  └── dto/
│     ├── create-account.request.dto.ts
│     ├── update-account.request.dto.ts
│     └── account.response.dto.ts
│
├── interface/                 # 🔌 HTTP / PRESENTACIÓN
│  ├── accounts.controller.ts
│  ├── account.presenter.ts    # Mapea entidad → DTO
│  └── account-balance.presenter.ts
│
├── infrastructure/            # 🔧 ADAPTADORES
│  ├── repositories/
│  │  ├── account.repository.ts      # Implementación (adapter)
│  │  └── account-balance.repository.ts
│  │
│  ├── event-handlers/
│  │  └── ... (actualizar otros agregados)
│  │
│  └── providers/
│     └── prisma.provider.ts  # Cliente Prisma inyectable
│
└── accounts.module.ts
```

---

## Ejemplo Completo: CreateAccountCommand

### 1. Domain Layer (Lógica Pura)

```typescript
// domain/entities/account.entity.ts
export class Account {
  id: string;
  workspaceId: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: Decimal;
  currentBalance: Decimal;
  createdAt: Date;
  updatedAt: Date;

  // Métodos de dominio (lógica pura)
  static create(id: string, props: AccountProps): Account {
    const account = new Account();
    account.id = id;
    account.workspaceId = props.workspaceId;
    account.name = props.name;
    account.type = props.type;
    account.currency = props.currency;
    account.initialBalance = props.initialBalance;
    account.currentBalance = props.initialBalance;
    account.createdAt = new Date();
    account.updatedAt = new Date();
    return account;
  }

  // Validación en el agregado
  canTransfer(amount: Decimal): boolean {
    return this.currentBalance.greaterThanOrEqual(amount);
  }

  updateBalance(newBalance: Decimal): void {
    if (newBalance.lessThan(0)) {
      throw new NegativeBalanceException();
    }
    this.currentBalance = newBalance;
    this.updatedAt = new Date();
  }
}
```

```typescript
// domain/repositories/account.repository.ts
export interface IAccountRepository {
  save(account: Account): Promise<Account>;
  findById(id: string): Promise<Account | null>;
  findByWorkspace(workspaceId: string): Promise<Account[]>;
  delete(id: string): Promise<void>;
}
```

```typescript
// domain/events/account-created.event.ts
export class AccountCreatedDomainEvent {
  constructor(
    public readonly accountId: string,
    public readonly workspaceId: string,
    public readonly account: Account,
  ) {}
}
```

---

### 2. Application Layer (Orquestación)

```typescript
// application/commands/create-account/create-account.dto.ts
export class CreateAccountDto {
  @IsString()
  name: string;

  @IsEnum(AccountType)
  type: AccountType;

  @IsString()
  @Length(3, 3)
  currency: string;

  @IsDecimal()
  initialBalance: Decimal;
}
```

```typescript
// application/commands/create-account/create-account.command.ts
export class CreateAccountCommand {
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly createAccountDto: CreateAccountDto,
  ) {}
}
```

```typescript
// application/commands/create-account/create-account.handler.ts
@CommandHandler(CreateAccountCommand)
export class CreateAccountHandler
  implements ICommandHandler<CreateAccountCommand> {
  constructor(
    private readonly accountRepository: IAccountRepository,
    private readonly eventBus: EventBus,
    private readonly auditService: AuditService,
  ) {}

  async execute(command: CreateAccountCommand): Promise<AccountDto> {
    // 1. Validar permisos (workspace member check)
    // 2. Crear agregado de dominio
    const account = Account.create(generateId(), {
      workspaceId: command.workspaceId,
      name: command.createAccountDto.name,
      type: command.createAccountDto.type,
      currency: command.createAccountDto.currency,
      initialBalance: command.createAccountDto.initialBalance,
    });

    // 3. Guardar en repositorio
    const savedAccount = await this.accountRepository.save(account);

    // 4. Publicar evento de dominio
    this.eventBus.publish(
      new AccountCreatedDomainEvent(
        savedAccount.id,
        savedAccount.workspaceId,
        savedAccount,
      ),
    );

    // 5. Registrar auditoría
    await this.auditService.log({
      userId: command.userId,
      action: AuditAction.ACCOUNT_CREATED,
      entityId: savedAccount.id,
      entityType: 'Account',
    });

    // 6. Retornar DTO
    return AccountPresenter.toDto(savedAccount);
  }
}
```

---

### 3. Application Layer (Queries)

```typescript
// application/queries/get-account/get-account.query.ts
export class GetAccountQuery {
  constructor(
    public readonly accountId: string,
    public readonly workspaceId: string,
  ) {}
}
```

```typescript
// application/queries/get-account/get-account.handler.ts
@QueryHandler(GetAccountQuery)
export class GetAccountHandler implements IQueryHandler<GetAccountQuery> {
  constructor(private readonly accountRepository: IAccountRepository) {}

  async execute(query: GetAccountQuery): Promise<AccountDto> {
    const account = await this.accountRepository.findById(query.accountId);

    if (!account) {
      throw new AccountNotFoundException(query.accountId);
    }

    if (account.workspaceId !== query.workspaceId) {
      throw new UnauthorizedException();
    }

    return AccountPresenter.toDto(account);
  }
}
```

---

### 4. Interface Layer (Controller)

```typescript
// interface/accounts.controller.ts
@Controller('workspaces/:workspaceId/accounts')
@UseGuards(AuthGuard)
export class AccountsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly currentUser: CurrentUser,
  ) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() createAccountDto: CreateAccountDto,
  ): Promise<AccountDto> {
    return this.commandBus.execute(
      new CreateAccountCommand(workspaceId, this.currentUser.id, createAccountDto),
    );
  }

  @Get(':accountId')
  async findOne(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
  ): Promise<AccountDto> {
    return this.queryBus.execute(new GetAccountQuery(accountId, workspaceId));
  }

  @Get()
  async findAll(
    @Param('workspaceId') workspaceId: string,
  ): Promise<AccountDto[]> {
    return this.queryBus.execute(new GetAccountsQuery(workspaceId));
  }

  @Patch(':accountId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
    @Body() updateAccountDto: UpdateAccountDto,
  ): Promise<AccountDto> {
    return this.commandBus.execute(
      new UpdateAccountCommand(
        accountId,
        workspaceId,
        this.currentUser.id,
        updateAccountDto,
      ),
    );
  }

  @Delete(':accountId')
  async delete(
    @Param('workspaceId') workspaceId: string,
    @Param('accountId') accountId: string,
  ): Promise<void> {
    return this.commandBus.execute(
      new DeleteAccountCommand(accountId, workspaceId, this.currentUser.id),
    );
  }
}
```

---

### 5. Infrastructure Layer (Repository Adapter)

```typescript
// infrastructure/repositories/account.repository.ts
@Injectable()
export class AccountRepository implements IAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(account: Account): Promise<Account> {
    const saved = await this.prisma.account.upsert({
      where: { id: account.id },
      create: {
        id: account.id,
        workspaceId: account.workspaceId,
        name: account.name,
        type: account.type,
        currency: account.currency,
        initialBalance: account.initialBalance,
        currentBalance: account.currentBalance,
      },
      update: {
        name: account.name,
        currency: account.currency,
        currentBalance: account.currentBalance,
        updatedAt: account.updatedAt,
      },
    });

    return this.toDomain(saved);
  }

  async findById(id: string): Promise<Account | null> {
    const raw = await this.prisma.account.findUnique({
      where: { id },
    });

    return raw ? this.toDomain(raw) : null;
  }

  async findByWorkspace(workspaceId: string): Promise<Account[]> {
    const raw = await this.prisma.account.findMany({
      where: { workspaceId },
    });

    return raw.map((r) => this.toDomain(r));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.account.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private toDomain(raw: any): Account {
    const account = new Account();
    account.id = raw.id;
    account.workspaceId = raw.workspaceId;
    account.name = raw.name;
    account.type = raw.type;
    account.currency = raw.currency;
    account.initialBalance = raw.initialBalance;
    account.currentBalance = raw.currentBalance;
    account.createdAt = raw.createdAt;
    account.updatedAt = raw.updatedAt;
    return account;
  }
}
```

---

### 6. Infrastructure Layer (Event Handler)

```typescript
// infrastructure/event-handlers/account-created.handler.ts
@EventsHandler(AccountCreatedDomainEvent)
export class AccountCreatedEventHandler
  implements IEventHandler<AccountCreatedDomainEvent> {
  constructor(private readonly eventBus: EventBus) {}

  async handle(event: AccountCreatedDomainEvent) {
    // Aquí pueden ocurrir efectos secundarios:
    // - Enviar email
    // - Actualizar cache
    // - Publicar evento de aplicación (si es necesario)
    // - Sincronizar con otra BD

    console.log(`Account created: ${event.accountId}`);
  }
}
```

---

### 7. Module Configuration

```typescript
// accounts.module.ts
@Module({
  imports: [CqrsModule, EventEmitterModule.forRoot()],
  controllers: [AccountsController],
  providers: [
    // Commands
    CreateAccountHandler,
    UpdateAccountHandler,
    DeleteAccountHandler,

    // Queries
    GetAccountHandler,
    GetAccountsHandler,
    GetAccountBalanceHistoryHandler,

    // Repositories (adapters)
    {
      provide: 'IAccountRepository',
      useClass: AccountRepository,
    },

    // Services
    AccountApplicationService,

    // Event Handlers
    AccountCreatedEventHandler,
  ],
  exports: ['IAccountRepository', AccountApplicationService],
})
export class AccountsModule {}
```

---

## Beneficios de esta Arquitectura

| Aspecto | Beneficio |
|--------|----------|
| **Domain** | Lógica de negocio pura, sin dependencias externas |
| **Application** | Orquestación, transacciones, permisos |
| **Interface** | Solo HTTP mapping, validación básica |
| **Infrastructure** | Cambiar Prisma → MongoDB sin tocar domain/application |
| **CQRS** | Lectura y escritura separadas, optimizables independientemente |
| **DDD** | Agregados coherentes, consistencia fuerte por agregado |
| **Events** | Auditoría automática, integración con otros servicios |
| **Testing** | Unit test domain sin BD, integration test con TestContainer |

---

## Plan de Implementación (siguiendo esta arquitectura)

### Fase 1: Fundación ✅
1. ✅ Database schema + migrations
2. ✅ CQRS + Event Bus packages
3. ✅ Base entities y exceptions (User, Workspace)
4. ✅ Repository interfaces

### Fase 2: Auth Module ✅
5. ✅ User domain entity
6. ✅ Login/Register commands
7. ✅ JWT strategy + guard

### Fase 3: Workspaces ✅
8. ✅ Workspace entity + commands
9. ✅ WorkspaceMember + roles
10. ✅ Permission guard

### Refactoring DDD completo (2026-05-01) ✅
- ✅ Subscription entity + value objects + handlers tipados
- ✅ Payments entities (PaymentTransaction, PaymentMethod)
- ✅ Eliminados todos los `as any` en repositorios y handlers
- ✅ Event handlers PaymentCompleted/Failed movidos a SubscriptionsModule
- ✅ Lógica de Culqi (checkout) movida del controller al handler
- ✅ SavePaymentMethodCommand y GetPaymentMethodsQuery extraídos del controller

### Fase 4: Financial Core ← SIGUIENTE
11. Account module (completo)
12. Category module
13. Contact module

### Fase 5: Transactions (el más complejo)
14. Transaction aggregate
15. AccountEntry + LoanRecord
16. Event handlers (consistency)

### Fase 6: Advanced
17. RecurringTransaction + scheduler
18. Reports / DailySnapshot
19. AuditLog

---

---

## ✅ Inconsistencias Resueltas (2026-05-01)

### Subscription Module — Entity de Dominio creada ✅

`domain/entities/subscription.entity.ts` implementa el patrón DDD completo:
- `static create()` y `static createFromPersistence(props: SubscriptionPersistenceProps)`
- Métodos de dominio: `upgradePlan()`, `activate()`, `cancel()`, `markAsPastDue()`
- Repositorio tipado: `Promise<Subscription | null>`, sin `any`

### Payments Module — Refactoring completo ✅

- `PaymentTransaction` y `PaymentMethod` con `createFromPersistence` tipado
- Repositorios usan tipos Prisma (`PrismaPaymentTransaction`, `PrismaPaymentMethod`)
- Handlers con retornos tipados (`Promise<InitializePaymentResponseDto>`, etc.)
- `PaymentCompletedEventHandler` y `PaymentFailedEventHandler` viven en **SubscriptionsModule** (correcto: modifican el agregado Subscription)

---

### Estándares para Nuevos Módulos (OBLIGATORIO)

**Cada módulo debe seguir este patrón mínimo:**

1. **Domain Entity** — `domain/entities/{module}.entity.ts`
   - No puede usar `any`
   - Debe tener métodos de dominio (validación, cambios de estado)
   - Debe tener `static create()` y `static createFromPersistence()`

2. **Repository Interface** — `domain/repositories/{module}.repository.ts`
   - Tipado con la Entity: `Promise<Entity | null>`, NO `any`
   - Métodos CRUD + queries específicas del negocio

3. **Repository Implementation** — `infrastructure/repositories/{module}.repository.ts`
   - Implementa la interfaz de dominio
   - Tiene método `toDomain(raw): Entity` para mapeo Prisma → Entity

4. **Exceptions** — `domain/exceptions/`
   - `{Entity}NotFoundException`, `Invalid{Entity}Exception`, etc.
   - Lanzadas en domain/application, nunca dejar que Prisma lance errores crudos

5. **Application Layer**
   - Commands y Queries con tipado fuerte
   - Handlers que usan Entity, no raw objects
   - DTOs separados de Entities

6. **Value Objects** — `domain/value-objects/`
   - Para conceptos con validación (Email, Password, Currency, SubscriptionPlan, etc.)
   - Encapsulan la validación, no usar strings puros

**NO permitido:**
- ❌ Usar `any` en repositorios o handlers
- ❌ Handlers que manejan Prisma directamente sin pasar por Entity
- ❌ Entidades sin métodos de dominio
- ❌ Queries que retornan datos crudos de Prisma

---

## Próximos pasos

**Fase 4: Financial Core.** Empezar con el módulo `accounts`.
