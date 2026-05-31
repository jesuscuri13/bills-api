import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

let savepointCounter = 0;

/**
 * Inicia un savepoint de la BD para el test (rollback ultra-rápido sin truncate)
 */
export async function beginTestTransaction() {
  savepointCounter++;
  const savepointName = `sp_test_${savepointCounter}`;
  await prisma.$executeRawUnsafe(`SAVEPOINT ${savepointName}`);
  return savepointName;
}

/**
 * Revierte al savepoint (rollback del test)
 */
export async function rollbackTestTransaction(savepointName: string) {
  await prisma.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ${savepointName}`);
}

/**
 * Helpers para usar en beforeEach/afterEach
 */
export const setupDatabaseTransaction = async () => {
  return beginTestTransaction();
};

export const teardownDatabaseTransaction = async (savepointName: string) => {
  return rollbackTestTransaction(savepointName);
};

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
