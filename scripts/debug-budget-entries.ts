import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const USER_ID = 'cc10262d-8467-48d2-a959-4d2929e972fe';

async function main() {
  const member = await prisma.workspaceMember.findFirst({
    where: { userId: USER_ID, deletedAt: null },
    include: { workspace: true },
  });
  if (!member) { console.log('No workspace found for user'); return; }
  const wsId = member.workspaceId;
  console.log(`Workspace: ${wsId} (${member.workspace.name})\n`);

  // 1. Check actual DB column type — is it DATE or DATETIME?
  const colType = await prisma.$queryRaw<Array<{ COLUMN_NAME: string; DATA_TYPE: string; COLUMN_TYPE: string }>>`
    SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'transactions' AND COLUMN_NAME = 'date'
  `;
  console.log('=== DB column type for transactions.date ===');
  console.log(colType);

  // 2. All EXPENSE transactions for May 28-30, showing raw DB date value and isHidden/reversalOfId
  const rows = await prisma.$queryRaw<Array<{
    raw_date: string; description: string; is_hidden: number;
    reversal_of_id: string | null; entry_id: string; expense_amount: string; tx_id: string;
  }>>`
    SELECT
      DATE_FORMAT(t.date, '%Y-%m-%d') as raw_date,
      t.description, t.is_hidden, t.reversal_of_id,
      e.id as entry_id, e.expense_amount, t.id as tx_id
    FROM transactions t
    JOIN account_entries e ON e.transaction_id = t.id
    WHERE t.workspace_id = ${wsId}
      AND t.type = 'EXPENSE'
      AND t.deleted_at IS NULL
      AND e.deleted_at IS NULL
      AND t.date BETWEEN '2026-05-28' AND '2026-05-30'
    ORDER BY t.date, t.is_hidden, t.id
  `;

  console.log('\n=== ALL EXPENSE entries May 28-30 (including hidden) ===');
  for (const r of rows) {
    const hidden = r.is_hidden ? ' [HIDDEN]' : '';
    const reversal = r.reversal_of_id ? ` [reversal of ${r.reversal_of_id}]` : '';
    console.log(`  ${r.raw_date}  "${r.description}"${hidden}${reversal}  expense=${r.expense_amount}  entry=${r.entry_id}`);
  }

  // 3. What the handler actually sums (isHidden=false only)
  const visibleRows = rows.filter(r => !r.is_hidden);
  const byDate: Record<string, number> = {};
  for (const r of visibleRows) {
    byDate[r.raw_date] = (byDate[r.raw_date] ?? 0) + Number(r.expense_amount);
  }
  console.log('\n=== Visible totals by date (what handler sums) ===');
  for (const [date, total] of Object.entries(byDate).sort()) {
    console.log(`  ${date}: S/. ${total.toFixed(2)} (${Math.round(total * 100)} cents)`);
  }

  // 4. Confirm handler aggregate matches
  const todayStart = new Date('2026-05-30T00:00:00.000Z');
  const todayEnd   = new Date('2026-05-31T00:00:00.000Z');
  const yestStart  = new Date('2026-05-29T00:00:00.000Z');
  const [todayAgg, yestAgg] = await Promise.all([
    prisma.accountEntry.aggregate({
      _sum: { expenseAmount: true },
      where: {
        transaction: { workspaceId: wsId, type: 'EXPENSE', isHidden: false, deletedAt: null, date: { gte: todayStart, lt: todayEnd } },
        deletedAt: null,
      },
    }),
    prisma.accountEntry.aggregate({
      _sum: { expenseAmount: true },
      where: {
        transaction: { workspaceId: wsId, type: 'EXPENSE', isHidden: false, deletedAt: null, date: { gte: yestStart, lt: todayStart } },
        deletedAt: null,
      },
    }),
  ]);
  console.log('\n=== Handler aggregate (with ?date=2026-05-30) ===');
  console.log(`  spentTodayCents:     ${Math.round(Number(todayAgg._sum.expenseAmount ?? 0) * 100)}  (S/. ${Number(todayAgg._sum.expenseAmount ?? 0).toFixed(2)})`);
  console.log(`  spentYesterdayCents: ${Math.round(Number(yestAgg._sum.expenseAmount ?? 0) * 100)}  (S/. ${Number(yestAgg._sum.expenseAmount ?? 0).toFixed(2)})`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
