import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";

export async function GET() {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const rates = await prisma.itemRate.findMany({
    where: { shopId: session.shopId },
    orderBy: { itemName: "asc" },
  });

  return NextResponse.json({
    itemRates: rates.map((r) => ({
      itemName: r.itemName,
      lastRate: Number(r.lastRate),
      unit: r.unit,
    })),
  });
}
