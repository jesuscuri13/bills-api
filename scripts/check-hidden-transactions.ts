import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const hidden = await prisma.transaction.findMany({
    where: { isHidden: true, deletedAt: null },
    select: {
      id: true,
      description: true,
      date: true,
      isHidden: true,
      reversalOfId: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  console.log(`Hidden transactions (isHidden=true, not deleted): ${hidden.length}`);
  console.table(hidden);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
