import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() ?? "";

  const customers = await prisma.customer.findMany({
    where: {
      shopId: session.shopId,
      ...(search
        ? {
            name: {
              contains: search,
              mode: "insensitive",
            },
          }
        : {}),
    },
    orderBy: [{ balance: "desc" }, { name: "asc" }],
  });

  return NextResponse.json({
    customers: customers.map((c) => ({
      id: c.id,
      name: c.name,
      balance: Number(c.balance),
      createdAt: c.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  try {
    const body = (await request.json()) as { name?: unknown };
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (name.length < 2) {
      return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
    }

    const existing = await prisma.customer.findFirst({
      where: {
        shopId: session.shopId,
        name: { equals: name, mode: "insensitive" },
      },
    });

    if (existing) {
      return NextResponse.json({
        customer: {
          id: existing.id,
          name: existing.name,
          balance: Number(existing.balance),
          createdAt: existing.createdAt.toISOString(),
        },
      });
    }

    const created = await prisma.customer.create({
      data: {
        shopId: session.shopId,
        name,
        balance: 0,
      },
    });

    return NextResponse.json(
      {
        customer: {
          id: created.id,
          name: created.name,
          balance: Number(created.balance),
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to create customer." }, { status: 500 });
  }
}
