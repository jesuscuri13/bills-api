# Testing Guide

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Create Test Database
Asegúrate que tienes MySQL corriendo y crea la base de datos:

```bash
mysql -u root -p -e "CREATE DATABASE db_bills_tests;"
```

### 3. Initialize Test Database
```bash
npm run db:test:setup
```

Este comando:
- Ejecuta migraciones en la BD de pruebas (`db_bills_tests`)
- Siembra datos iniciales (plan configs)

## Running Tests

### Unit Tests
```bash
npm test
```

### Unit Tests (Watch Mode)
```bash
npm test:watch
```

### E2E Tests
```bash
npm run test:e2e
```

### Coverage Report
```bash
npm run test:cov
```

## Test Database Isolation

- Tests usan `.env.test` automáticamente (variable `NODE_ENV=test`)
- Cada test debe limpiar sus datos (no usa truncate automático)
- BD de pruebas: `db_bills_tests`
- BD de desarrollo: `db_bills`

## Resetting Test Database

Si necesitas resetear la BD de pruebas completamente:

```bash
# Drop y recrear
mysql -u root -p -e "DROP DATABASE db_bills_tests; CREATE DATABASE db_bills_tests;"

# Reinicializar
npm run db:test:setup
```

## E2E Test Parallelism

Los tests E2E comparten la misma base de datos, por lo que **deben ejecutarse en serie**. El archivo `jest.config.e2e.js` ya tiene `maxWorkers: 1` configurado. No cambiar esto — correrlos en paralelo causa race conditions entre tests.

## Best Practices

1. **Isolation**: Cada test debe crear sus propios datos
2. **Cleanup**: Limpiar datos después de cada test en `afterEach()`
3. **Seeding**: Usar `prisma/seed.ts` solo para datos inmutables (plan configs)
4. **Factories**: Crear data factories en `test/factories/` para test data consistente
