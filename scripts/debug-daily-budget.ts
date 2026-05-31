import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const USER_ID = 'cc10262d-8467-48d2-a959-4d2929e972fe';

async function main() {
  const member = await prisma.workspaceMember.findFirst({
    where: { userId: USER_ID, deletedAt: null },
    include: { workspace: true },
  });
  if (!member) { console.log('No workspace found'); return; }

  const ws = member.workspace;
  console.log(`weekendMultiplier = ${ws.weekendMultiplier}`);
  console.log(`monthlyBudget    = ${ws.monthlyBudget}`);

  const monthlyBudgetCents = Math.round(Number(ws.monthlyBudget ?? 0) * 100);
  const weekendMultiplier = Number(ws.weekendMultiplier ?? 1.0);

  // May 2026
  const year = 2026, month = 4; // month=4 = May (0-indexed)
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  let totalWeightedDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(Date.UTC(year, month, d)).getUTCDay();
    totalWeightedDays += (dow === 0 || dow === 6) ? weekendMultiplier : 1;
  }

  const baseDailyCents = totalWeightedDays > 0 ? monthlyBudgetCents / totalWeightedDays : 0;

  // May 30 = Saturday
  const todayDow = new Date(Date.UTC(2026, 4, 30)).getUTCDay();
  const todayMultiplier = (todayDow === 0 || todayDow === 6) ? weekendMultiplier : 1;
  const dailyBudgetCents = Math.floor(baseDailyCents * todayMultiplier);

  console.log(`\ndaysInMonth       = ${daysInMonth}`);
  console.log(`totalWeightedDays = ${totalWeightedDays}`);
  console.log(`baseDailyCents    = ${baseDailyCents.toFixed(2)}`);
  console.log(`todayDow          = ${todayDow} (0=Sun, 6=Sat)`);
  console.log(`todayMultiplier   = ${todayMultiplier}`);
  console.log(`dailyBudgetCents  = ${dailyBudgetCents}  (S/. ${(dailyBudgetCents / 100).toFixed(2)})`);
  console.log(`\nwithout multiplier: ${Math.floor(monthlyBudgetCents / daysInMonth)}  (S/. ${(Math.floor(monthlyBudgetCents / daysInMonth) / 100).toFixed(2)})`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
