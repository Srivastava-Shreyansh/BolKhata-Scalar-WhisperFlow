import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";

export async function PUT(
  request: Request,
  context: { params: Promise<{ itemName: string }> }
) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { itemName } = await context.params;
  const normalizedName = decodeURIComponent(itemName).trim().toLowerCase();

  try {
    const body = (await request.json()) as { lastRate?: unknown; unit?: unknown };
    const lastRate = Number(body.lastRate);
    const unit = typeof body.unit === "string" && body.unit.trim() ? body.unit.trim() : "pcs";

    if (!normalizedName || !Number.isFinite(lastRate) || lastRate <= 0) {
      return NextResponse.json({ error: "Valid itemName and lastRate required." }, { status: 400 });
    }

    const updated = await prisma.itemRate.upsert({
      where: {
        shopId_itemName: {
          shopId: session.shopId,
          itemName: normalizedName,
        },
      },
      update: { lastRate, unit },
      create: {
        shopId: session.shopId,
        itemName: normalizedName,
        lastRate,
        unit,
      },
    });

    return NextResponse.json({
      itemRate: {
        itemName: updated.itemName,
        lastRate: Number(updated.lastRate),
        unit: updated.unit,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to update item rate." }, { status: 500 });
  }
}
