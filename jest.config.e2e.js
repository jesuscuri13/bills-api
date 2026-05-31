/**
 * Jest Config para E2E Tests
 *
 * PROPÓSITO: Tests que exploran la integración real de todos los módulos
 * EJECUCIÓN: npm run test:e2e
 *
 * Cubre:
 * - Auth (register, login, get current user)
 * - Subscriptions (list plans, get subscription, upgrade)
 * - Payments (initialize payment, webhooks, payment methods)
 * - Workspaces (create, list, get)
 */

module.exports = {
  displayName: 'E2E Tests',
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/test/e2e/**/*.e2e-spec.ts'],

  // Configuración de timeouts
  testTimeout: 30000,

  // E2E tests share a real database — run sequentially to avoid state contamination
  maxWorkers: 1,

  // ts-jest configuration — transformar también .js para soportar ESM en node_modules (otplib, @scure)
  transform: {
    '^.+\\.(t|j)sx?$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        allowJs: true,
      },
    }],
  },

  // Resolver módulos: path aliases + mock uuid (ESM)
  moduleNameMapper: {
    '^uuid$': '<rootDir>/test/__mocks__/uuid.js',
    '^@common/(.*)$': '<rootDir>/src/common/$1',
    '^@modules/(.*)$': '<rootDir>/src/modules/$1',
  },

  // Transformar ESM en node_modules (uuid, otplib, @scure, @noble)
  transformIgnorePatterns: [
    'node_modules/(?!(uuid|otplib|@otplib|@scure|@noble)/)',
  ],

  // Setuppers
  setupFilesAfterEnv: ['<rootDir>/test/e2e/setup.ts'],

  // Coverage - menos estricto para E2E
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.interface.ts',
    '!src/**/*.dto.ts',
    '!src/**/**/index.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 30,
      functions: 30,
      lines: 30,
      statements: 30,
    },
  },

  // Logging
  verbose: true,
};
