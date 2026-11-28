import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { serverEnv } from "../src/lib/env";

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

    return { user, shop };
  } finally {
    if (ownClient) {
      await prisma.$disconnect();
    }
  }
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
