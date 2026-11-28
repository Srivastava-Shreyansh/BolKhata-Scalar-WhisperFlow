import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        shops: {
          take: 1,
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!user || user.shops.length === 0) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const shop = user.shops[0];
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
    return NextResponse.json({ error: "Failed to sign in." }, { status: 500 });
  }
}
