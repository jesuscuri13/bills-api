import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ── Currencies ────────────────────────────────────────────────────────────
  const currencies = [
    { code: 'PEN', name: 'Sol peruano',    symbol: 'S/.', decimalPlaces: 2 },
    { code: 'USD', name: 'US Dollar',      symbol: '$',   decimalPlaces: 2 },
    { code: 'EUR', name: 'Euro',           symbol: '€',   decimalPlaces: 2 },
    { code: 'GBP', name: 'Pound sterling', symbol: '£',   decimalPlaces: 2 },
    { code: 'CLP', name: 'Peso chileno',   symbol: '$',   decimalPlaces: 0 },
    { code: 'COP', name: 'Peso colombiano',symbol: '$',   decimalPlaces: 0 },
    { code: 'MXN', name: 'Peso mexicano',  symbol: '$',   decimalPlaces: 2 },
    { code: 'BRL', name: 'Real brasileño', symbol: 'R$',  decimalPlaces: 2 },
  ];

  for (const c of currencies) {
    await prisma.currency.upsert({
      where: { code: c.code },
      update: { name: c.name, symbol: c.symbol, decimalPlaces: c.decimalPlaces },
      create: c,
    });
  }

  // ── Financial Institutions ────────────────────────────────────────────────
  const institutions = [
    // Perú — Bancos
    { name: 'BCP',          type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'Interbank',    type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'BBVA',         type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'Scotiabank',   type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'BanBif',       type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'Mibanco',      type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'Pichincha',    type: 'BANK' as const,           countryCode: 'PE' },
    { name: 'GNB',          type: 'BANK' as const,           countryCode: 'PE' },
    // Perú — Billeteras digitales
    { name: 'Yape',         type: 'DIGITAL_WALLET' as const, countryCode: 'PE' },
    { name: 'Plin',         type: 'DIGITAL_WALLET' as const, countryCode: 'PE' },
    { name: 'Tunki',        type: 'DIGITAL_WALLET' as const, countryCode: 'PE' },
    // Internacional
    { name: 'PayPal',       type: 'DIGITAL_WALLET' as const, countryCode: 'GL' },
    { name: 'Wise',         type: 'DIGITAL_WALLET' as const, countryCode: 'GL' },
    { name: 'Revolut',      type: 'DIGITAL_WALLET' as const, countryCode: 'GL' },
  ];

  for (const inst of institutions) {
    await prisma.financialInstitution.upsert({
      where: { name_countryCode: { name: inst.name, countryCode: inst.countryCode } },
      update: { type: inst.type },
      create: inst,
    });
  }

  // ── Plan Configs ──────────────────────────────────────────────────────────
  await prisma.planConfig.upsert({
    where: { plan: 'FREE' },
    update: {},
    create: {
      plan: 'FREE',
      maxWorkspaces: 1,
      maxMembersPerWorkspace: 1,
      maxAccountsPerWorkspace: 3,
      historyMonths: 3,
      canExportData: false,
      canUseRecurring: false,
      canInviteMembers: false,
      canViewReports: true,
      canManageContacts: true,
      displayName: 'Plan Gratuito',
      monthlyPriceCents: 0,
      yearlyPriceCents: 0,
    },
  });

  await prisma.planConfig.upsert({
    where: { plan: 'BASIC' },
    update: {},
    create: {
      plan: 'BASIC',
      maxWorkspaces: 3,
      maxMembersPerWorkspace: 5,
      maxAccountsPerWorkspace: 10,
      historyMonths: 12,
      canExportData: true,
      canUseRecurring: true,
      canInviteMembers: true,
      canViewReports: true,
      canManageContacts: true,
      displayName: 'Plan Básico',
      monthlyPriceCents: 4900,
      yearlyPriceCents: 49900,
    },
  });

  await prisma.planConfig.upsert({
    where: { plan: 'PRO' },
    update: {},
    create: {
      plan: 'PRO',
      maxWorkspaces: -1,
      maxMembersPerWorkspace: -1,
      maxAccountsPerWorkspace: -1,
      historyMonths: -1,
      canExportData: true,
      canUseRecurring: true,
      canInviteMembers: true,
      canViewReports: true,
      canManageContacts: true,
      displayName: 'Plan Pro',
      monthlyPriceCents: 9900,
      yearlyPriceCents: 99900,
    },
  });

  console.log('Seed completed successfully');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Seed error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
