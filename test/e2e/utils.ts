import { PrismaService } from '@common/infrastructure/prisma';

export function createTestDatabase() {
  let prismaInstance: PrismaService | null = null;

  return {
    async setup() {
      prismaInstance = new PrismaService();
      await prismaInstance.$connect();
    },
    async teardown() {
      if (prismaInstance) {
        await prismaInstance.$disconnect();
        prismaInstance = null;
      }
    },
    getPrisma() {
      return prismaInstance;
    },
  };
}

export async function disconnectDatabase() {
  // NestJS handles this
}
