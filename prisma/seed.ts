import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { serverEnv } from "../src/lib/env";

const SEED_RATES = [
  { itemName: "chini", lastRate: 45, unit: "kg" },
  { itemName: "tel", lastRate: 145, unit: "L" },
  { itemName: "namak", lastRate: 20, unit: "packet" },
  { itemName: "atta", lastRate: 40, unit: "kg" },
  { itemName: "chawal", lastRate: 65, unit: "kg" },
  { itemName: "dal", lastRate: 130, unit: "kg" },
  { itemName: "chai", lastRate: 120, unit: "packet" },
  { itemName: "doodh", lastRate: 60, unit: "L" },
];

const SEED_CUSTOMERS = ["Ramesh", "Sharma ji", "Verma ji", "Sunita Devi", "Mohan Lal"];

interface SeedTxnDef {
  daysAgo: number;
  customer?: string;
  type: "SALE" | "REPAYMENT";
  items: Array<{
    itemName: string;
    displayName: string;
    quantity: number;
    unit: string;
    unitRate: number;
    lineTotal: number;
  }>;
  total: number;
  paidAmount: number;
  creditAmount: number;
}

const SEED_TRANSACTIONS: SeedTxnDef[] = [
  {
    daysAgo: 13,
    customer: "Ramesh",
    type: "SALE",
    items: [
      { itemName: "atta", displayName: "Atta", quantity: 5, unit: "kg", unitRate: 40, lineTotal: 200 },
      { itemName: "tel", displayName: "Tel", quantity: 1, unit: "L", unitRate: 145, lineTotal: 145 },
    ],
    total: 345,
    paidAmount: 100,
    creditAmount: 245,
  },
  {
    daysAgo: 12,
    type: "SALE",
    items: [
      { itemName: "chini", displayName: "Chini", quantity: 2, unit: "kg", unitRate: 45, lineTotal: 90 },
      { itemName: "chai", displayName: "Chai Patti", quantity: 1, unit: "packet", unitRate: 120, lineTotal: 120 },
    ],
    total: 210,
    paidAmount: 210,
    creditAmount: 0,
  },
  {
    daysAgo: 11,
    customer: "Sharma ji",
    type: "SALE",
    items: [
      { itemName: "chawal", displayName: "Chawal", quantity: 4, unit: "kg", unitRate: 65, lineTotal: 260 },
      { itemName: "dal", displayName: "Dal", quantity: 2, unit: "kg", unitRate: 130, lineTotal: 260 },
    ],
    total: 520,
    paidAmount: 200,
    creditAmount: 320,
  },
  {
    daysAgo: 10,
    customer: "Verma ji",
    type: "SALE",
    items: [
      { itemName: "tel", displayName: "Tel", quantity: 2, unit: "L", unitRate: 145, lineTotal: 290 },
      { itemName: "namak", displayName: "Namak", quantity: 2, unit: "packet", unitRate: 20, lineTotal: 40 },
    ],
    total: 330,
    paidAmount: 0,
    creditAmount: 330,
  },
  {
    daysAgo: 9,
    customer: "Sunita Devi",
    type: "SALE",
    items: [
      { itemName: "doodh", displayName: "Doodh", quantity: 2, unit: "L", unitRate: 60, lineTotal: 120 },
      { itemName: "chini", displayName: "Chini", quantity: 1, unit: "kg", unitRate: 45, lineTotal: 45 },
    ],
    total: 165,
    paidAmount: 65,
    creditAmount: 100,
  },
  {
    daysAgo: 8,
    customer: "Sharma ji",
    type: "REPAYMENT",
    items: [],
    total: 120,
    paidAmount: 120,
    creditAmount: 0,
  },
  {
    daysAgo: 7,
    type: "SALE",
    items: [
      { itemName: "atta", displayName: "Atta", quantity: 10, unit: "kg", unitRate: 40, lineTotal: 400 },
    ],
    total: 400,
    paidAmount: 400,
    creditAmount: 0,
  },
  {
    daysAgo: 6,
    customer: "Mohan Lal",
    type: "SALE",
    items: [
      { itemName: "dal", displayName: "Dal", quantity: 3, unit: "kg", unitRate: 130, lineTotal: 390 },
      { itemName: "chini", displayName: "Chini", quantity: 2, unit: "kg", unitRate: 45, lineTotal: 90 },
    ],
    total: 480,
    paidAmount: 180,
    creditAmount: 300,
  },
  {
    daysAgo: 5,
    customer: "Ramesh",
    type: "SALE",
    items: [
      { itemName: "chawal", displayName: "Chawal", quantity: 5, unit: "kg", unitRate: 65, lineTotal: 325 },
      { itemName: "namak", displayName: "Namak", quantity: 1, unit: "packet", unitRate: 20, lineTotal: 20 },
    ],
    total: 345,
    paidAmount: 0,
    creditAmount: 345,
  },
  {
    daysAgo: 4,
    customer: "Verma ji",
    type: "REPAYMENT",
    items: [],
    total: 150,
    paidAmount: 150,
    creditAmount: 0,
  },
  {
    daysAgo: 3,
    type: "SALE",
    items: [
      { itemName: "tel", displayName: "Tel", quantity: 2, unit: "L", unitRate: 145, lineTotal: 290 },
      { itemName: "chai", displayName: "Chai Patti", quantity: 2, unit: "packet", unitRate: 120, lineTotal: 240 },
    ],
    total: 530,
    paidAmount: 530,
    creditAmount: 0,
  },
  {
    daysAgo: 2,
    customer: "Sunita Devi",
    type: "SALE",
    items: [
      { itemName: "atta", displayName: "Atta", quantity: 5, unit: "kg", unitRate: 40, lineTotal: 200 },
      { itemName: "doodh", displayName: "Doodh", quantity: 2, unit: "L", unitRate: 60, lineTotal: 120 },
    ],
    total: 320,
    paidAmount: 120,
    creditAmount: 200,
  },
  {
    daysAgo: 1,
    customer: "Sharma ji",
    type: "SALE",
    items: [
      { itemName: "chini", displayName: "Chini", quantity: 3, unit: "kg", unitRate: 45, lineTotal: 135 },
      { itemName: "tel", displayName: "Tel", quantity: 1, unit: "L", unitRate: 145, lineTotal: 145 },
    ],
    total: 280,
    paidAmount: 80,
    creditAmount: 200,
  },
  {
    daysAgo: 0,
    type: "SALE",
    items: [
      { itemName: "doodh", displayName: "Doodh", quantity: 3, unit: "L", unitRate: 60, lineTotal: 180 },
      { itemName: "namak", displayName: "Namak", quantity: 1, unit: "packet", unitRate: 20, lineTotal: 20 },
    ],
    total: 200,
    paidAmount: 200,
    creditAmount: 0,
  },
  {
    daysAgo: 0,
    customer: "Ramesh",
    type: "SALE",
    items: [
      { itemName: "dal", displayName: "Dal", quantity: 2, unit: "kg", unitRate: 130, lineTotal: 260 },
    ],
    total: 260,
    paidAmount: 100,
    creditAmount: 160,
  },
  {
    daysAgo: 0,
    customer: "Mohan Lal",
    type: "REPAYMENT",
    items: [],
    total: 100,
    paidAmount: 100,
    creditAmount: 0,
  },
];

async function populateDemoShopData(prisma: PrismaClient, shopId: string) {
  const now = new Date();
  const balances = new Map<string, number>();

  for (const name of SEED_CUSTOMERS) {
    balances.set(name, 0);
  }

  for (const txn of SEED_TRANSACTIONS) {
    if (!txn.customer) continue;
    const prev = balances.get(txn.customer) ?? 0;
    if (txn.type === "SALE") {
      balances.set(txn.customer, prev + txn.creditAmount);
    } else {
      balances.set(txn.customer, Math.max(0, prev - txn.paidAmount));
    }
  }

  const customerIdMap = new Map<string, string>();
  for (const name of SEED_CUSTOMERS) {
    const created = await prisma.customer.create({
      data: {
        shopId,
        name,
        balance: balances.get(name) ?? 0,
      },
    });
    customerIdMap.set(name, created.id);
  }

  for (const rate of SEED_RATES) {
    await prisma.itemRate.upsert({
      where: { shopId_itemName: { shopId, itemName: rate.itemName } },
      update: { lastRate: rate.lastRate, unit: rate.unit },
      create: { shopId, itemName: rate.itemName, lastRate: rate.lastRate, unit: rate.unit },
    });
  }

  for (const txn of SEED_TRANSACTIONS) {
    const createdAt = new Date(now);
    createdAt.setUTCDate(createdAt.getUTCDate() - txn.daysAgo);

    await prisma.transaction.create({
      data: {
        shopId,
        customerId: txn.customer ? (customerIdMap.get(txn.customer) ?? null) : null,
        items: txn.items,
        total: txn.total,
        paidAmount: txn.paidAmount,
        creditAmount: txn.creditAmount,
        type: txn.type,
        createdAt,
      },
    });
  }
}

export async function runSeed(externalPrisma?: PrismaClient) {
  const ownClient = !externalPrisma;
  const prisma =
    externalPrisma ??
    new PrismaClient({
      adapter: new PrismaPg({ connectionString: serverEnv.databaseUrl }),
    });

  try {
    const email = serverEnv.demoShopEmail.toLowerCase();
    const passwordHash = await bcrypt.hash(serverEnv.demoShopPassword, 10);

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
      },
    });

    const existingShop = await prisma.shop.findFirst({
      where: { userId: user.id, isDemoSeed: true },
    });

    const shop =
      existingShop ??
      (await prisma.shop.create({
        data: {
          userId: user.id,
          name: serverEnv.demoShopName,
          isDemoSeed: true,
        },
      }));

    const existingTxns = await prisma.transaction.count({
      where: { shopId: shop.id },
    });

    if (existingTxns === 0) {
      await populateDemoShopData(prisma, shop.id);
    }

    return { user, shop };
  } finally {
    if (ownClient) {
      await prisma.$disconnect();
    }
  }
}

export async function resetDemoData(prisma: PrismaClient, shopId: string) {
  await prisma.transaction.deleteMany({ where: { shopId } });
  await prisma.customer.deleteMany({ where: { shopId } });
  await prisma.itemRate.deleteMany({ where: { shopId } });
  await populateDemoShopData(prisma, shopId);
}

const isDirectExecution =
  typeof require !== "undefined" && require.main === module;

if (isDirectExecution) {
  runSeed()
    .then(({ shop }) => {
      console.log(`Seeded demo shop cleanly: ${shop.name} (${shop.id})`);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
