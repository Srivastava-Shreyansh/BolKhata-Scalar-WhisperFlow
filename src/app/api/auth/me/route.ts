import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth/session";

export async function GET() {
  const { session, error } = await requireApiSession();
  if (error) return error;
  return NextResponse.json({ session });
}
