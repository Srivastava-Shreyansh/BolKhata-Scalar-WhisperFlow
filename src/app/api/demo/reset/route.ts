import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { resetDemoData } from "../../../../../prisma/seed";

export async function POST() {
  const { session, error } = await requireApiSession();
  if (error) return error;

  if (!session.isDemoSeed) {
    return NextResponse.json(
      { error: "Reset Demo Data is only available for the Demo Shop." },
      { status: 403 }
    );
  }

  try {
    await resetDemoData(prisma, session.shopId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to reset demo data." }, { status: 500 });
  }
}
