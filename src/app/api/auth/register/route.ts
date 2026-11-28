import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      shopName?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const shopName = typeof body.shopName === "string" ? body.shopName.trim() : "";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    if (shopName.length < 2) {
      return NextResponse.json({ error: "Shop name is required." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash },
      });
      const shop = await tx.shop.create({
        data: { userId: user.id, name: shopName, isDemoSeed: false },
      });
      return { user, shop };
    });

    const token = await signSessionToken({
      userId: created.user.id,
      shopId: created.shop.id,
      shopName: created.shop.name,
      email: created.user.email,
      isDemoSeed: false,
    });

    const response = NextResponse.json(
      {
        user: { id: created.user.id, email: created.user.email },
        shop: { id: created.shop.id, name: created.shop.name, isDemoSeed: false },
      },
      { status: 201 }
    );
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to register shop." }, { status: 500 });
  }
}
