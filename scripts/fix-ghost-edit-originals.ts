import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Find all non-hidden transactions that have been superseded by a Ghost Edit correction
  // (i.e., another non-hidden transaction with reversalOfId pointing to them)
  const superseded = await prisma.$queryRaw<Array<{ id: string; date: Date; description: string }>>`
    SELECT DISTINCT t.id, t.date, t.description
    FROM transactions t
    INNER JOIN transactions correction
      ON correction.reversal_of_id = t.id
      AND correction.is_hidden = false
      AND correction.deleted_at IS NULL
    WHERE t.is_hidden = false
      AND t.deleted_at IS NULL
  `;

  console.log(`Found ${superseded.length} superseded originals to hide:`);
  for (const r of superseded) {
    console.log(`  ${r.id}  "${r.description}"  date=${String(r.date).slice(0, 15)}`);
  }

  if (superseded.length === 0) { console.log('Nothing to fix.'); return; }

  const ids = superseded.map((r) => r.id);
  const result = await prisma.transaction.updateMany({
    where: { id: { in: ids } },
    data: { isHidden: true },
  });

  console.log(`\nUpdated ${result.count} transactions → isHidden=true`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
