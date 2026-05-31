/**
 * Debug: ¿qué suma el budget/status endpoint y por qué?
 * Uso: npx ts-node -r tsconfig-paths/register scripts/debug-budget.ts
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const USER_ID = 'cc10262d-8467-48d2-a959-4d2929e972fe';

async function main() {
  // 1. Workspace del usuario
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: USER_ID, deletedAt: null },
    include: { workspace: true },
  });
  console.log('\n=== WORKSPACES ===');
  memberships.forEach(m =>
    console.log(`  ${m.workspace.id}  "${m.workspace.name}"  budget=${m.workspace.monthlyBudget}  role=${m.role}`),
  );

  if (memberships.length === 0) { console.log('Sin workspaces'); return; }
  const ws = memberships[0].workspace;
  const wsId = ws.id;

  // 2. Fechas que usa el handler (idéntico al código del API)
  const now = new Date();
  const year       = now.getUTCFullYear();
  const month      = now.getUTCMonth();
  const dayOfMonth = now.getUTCDate();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const monthStart     = new Date(Date.UTC(year, month, 1));
  const monthEnd       = new Date(Date.UTC(year, month + 1, 1));
  const todayStart     = new Date(Date.UTC(year, month, dayOfMonth));
  const todayEnd       = new Date(Date.UTC(year, month, dayOfMonth + 1));
  const yesterdayStart = new Date(Date.UTC(year, month, dayOfMonth - 1));

  console.log('\n=== FECHAS QUE USA EL HANDLER ===');
  console.log(`  now (UTC)       : ${now.toISOString()}`);
  console.log(`  now (local)     : ${now.toLocaleString('es-PE', { timeZone: 'America/Lima' })}`);
  console.log(`  monthStart      : ${monthStart.toISOString()}`);
  console.log(`  monthEnd        : ${monthEnd.toISOString()}`);
  console.log(`  yesterdayStart  : ${yesterdayStart.toISOString()}`);
  console.log(`  todayStart      : ${todayStart.toISOString()}`);
  console.log(`  todayEnd        : ${todayEnd.toISOString()}`);
  console.log(`  dayOfMonth(UTC) : ${dayOfMonth}  daysInMonth: ${daysInMonth}`);

  // 3. Transacciones EXPENSE de los últimos 7 días (por campo date)
  const recentTxns = await prisma.transaction.findMany({
    where: {
      workspaceId: wsId,
      type: 'EXPENSE',
      isHidden: false,
      deletedAt: null,
      date: { gte: new Date(Date.UTC(year, month, dayOfMonth - 6)) },
    },
    include: { accountEntries: { where: { deletedAt: null } } },
    orderBy: { date: 'asc' },
  });

  console.log('\n=== TRANSACCIONES EXPENSE (últimos 7 días, por campo date) ===');
  recentTxns.forEach(t => {
    const totalExpense = t.accountEntries.reduce(
      (s, e) => s + Number(e.expenseAmount ?? 0), 0,
    );
    console.log(
      `  date=${t.date.toISOString().slice(0, 10)}` +
      `  createdAt=${t.createdAt.toISOString()}` +
      `  "${t.description}"` +
      `  entries=${t.accountEntries.length}` +
      `  sum(expenseAmount)=${totalExpense.toFixed(2)}`,
    );
    t.accountEntries.forEach(e => {
      console.log(
        `    entry id=${e.id}` +
        `  expenseAmount=${e.expenseAmount ?? 'NULL'}` +
        `  incomeAmount=${e.incomeAmount ?? 'NULL'}` +
        `  transferAmount=${e.transferAmount ?? 'NULL'}`,
      );
    });
  });

  // 4. Lo que el handler suma para cada período
  const [monthResult, todayResult, yesterdayResult] = await Promise.all([
    prisma.accountEntry.aggregate({
      _sum: { expenseAmount: true },
      where: {
        transaction: { workspaceId: wsId, type: 'EXPENSE', isHidden: false, deletedAt: null, date: { gte: monthStart, lt: monthEnd } },
        deletedAt: null,
      },
    }),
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
        transaction: { workspaceId: wsId, type: 'EXPENSE', isHidden: false, deletedAt: null, date: { gte: yesterdayStart, lt: todayStart } },
        deletedAt: null,
      },
    }),
  ]);

  const spentMonth     = Math.round(Number(monthResult._sum.expenseAmount     ?? 0) * 100);
  const spentToday     = Math.round(Number(todayResult._sum.expenseAmount     ?? 0) * 100);
  const spentYesterday = Math.round(Number(yesterdayResult._sum.expenseAmount ?? 0) * 100);
  const monthlyBudgetCents = Math.round(Number(ws.monthlyBudget ?? 0) * 100);
  const dailyBudget    = Math.floor(monthlyBudgetCents / daysInMonth);

  console.log('\n=== RESULTADO CALCULADO (igual que el handler) ===');
  console.log(`  monthlyBudgetCents   : ${monthlyBudgetCents}`);
  console.log(`  dailyBudgetCents     : ${dailyBudget}  (${(dailyBudget/100).toFixed(2)} soles)`);
  console.log(`  spentThisMonthCents  : ${spentMonth}  (${(spentMonth/100).toFixed(2)} soles)`);
  console.log(`  spentTodayCents      : ${spentToday}  (${(spentToday/100).toFixed(2)} soles)`);
  console.log(`  spentYesterdayCents  : ${spentYesterday}  (${(spentYesterday/100).toFixed(2)} soles)`);
  console.log(`  deltaToday           : ${spentToday - dailyBudget}  (${((spentToday - dailyBudget) / 100).toFixed(2)} soles)`);
  console.log(`  deltaYesterday       : ${spentYesterday - dailyBudget}  (${((spentYesterday - dailyBudget) / 100).toFixed(2)} soles)`);

  // 5. Raw SQL para ver la zona horaria del servidor
  const tzResult = await prisma.$queryRaw<{ tz: string; now: Date; curdate: Date }[]>`
    SELECT @@global.time_zone as tz, NOW() as now, CURDATE() as curdate
  `;
  console.log('\n=== ZONA HORARIA DEL SERVIDOR MariaDB ===');
  console.log(`  @@global.time_zone : ${tzResult[0].tz}`);
  console.log(`  NOW()              : ${tzResult[0].now}`);
  console.log(`  CURDATE()          : ${tzResult[0].curdate}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
