import { afterAll, beforeAll, jest } from '@jest/globals';
/**
 * Setup para E2E Tests
 *
 * - Valida variables de entorno requeridas para Culqi
 * - Informa sobre la configuración antes de ejecutar
 * - Permite skipear tests si no hay credenciales
 */

beforeAll(() => {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║           E2E PAYMENTS TESTS - Culqi Integration              ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  const requiredEnvVars = [
    'CULQI_API_KEY',
    'CULQI_PUBLISHABLE_KEY',
    'CULQI_WEBHOOK_SECRET',
    'DATABASE_URL',
  ];

  const missing = requiredEnvVars.filter((env) => !process.env[env]);

  if (missing.length > 0) {
    console.warn(`⚠️  VARIABLES DE ENTORNO FALTANTES:\n`);
    missing.forEach((env) => {
      console.warn(`   - ${env}`);
    });
    console.warn(`\n💡 Para ejecutar tests E2E reales, configura:\n`);
    console.warn(`   cp .env.example .env.test.local`);
    console.warn(`   # Edita .env.test.local con credenciales de Culqi\n`);
  } else {
    console.log('✅ Credenciales de Culqi detectadas');
    console.log(`   API Key: ${process.env.CULQI_API_KEY?.substring(0, 10)}...`);
    console.log(`   Database: ${process.env.DATABASE_URL?.split('/').pop()}\n`);
  }

  // Set custom timeout para esta suite
  jest.setTimeout(30000);
});

afterAll(() => {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║                    E2E Tests Completados                        ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');
});
