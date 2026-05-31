import { beginTestTransaction, rollbackTestTransaction } from './database';

/**
 * Setup transaccional para cada test.
 * Guarda el savepoint para poder hacer rollback después.
 */
export class TestDatabase {
  private savepointName: string | null = null;

  async setup() {
    this.savepointName = await beginTestTransaction();
  }

  async teardown() {
    if (this.savepointName) {
      await rollbackTestTransaction(this.savepointName);
      this.savepointName = null;
    }
  }
}

/**
 * Factory para crear instancia de TestDatabase
 */
export function createTestDatabase() {
  return new TestDatabase();
}
