import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { serverEnv } from "@/lib/env";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";
import { runSeed } from "../../../../../prisma/seed";

export async function POST() {
  try {
    const demoEmail = serverEnv.demoShopEmail.toLowerCase();
    let user = await prisma.user.findUnique({
      where: { email: demoEmail },
      include: {
        shops: {
          where: { isDemoSeed: true },
          take: 1,
        },
      },
    });

    let shop = user?.shops[0];

    if (!user || !shop) {
      const seeded = await runSeed(prisma);
      user = { ...seeded.user, shops: [seeded.shop] };
      shop = seeded.shop;
    }

    const token = await signSessionToken({
      userId: user.id,
      shopId: shop.id,
      shopName: shop.name,
      email: user.email,
      isDemoSeed: shop.isDemoSeed,
    });

    const response = NextResponse.json({
      user: { id: user.id, email: user.email },
      shop: { id: shop.id, name: shop.name, isDemoSeed: shop.isDemoSeed },
    });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: "Demo login unavailable." }, { status: 500 });
  }
}
