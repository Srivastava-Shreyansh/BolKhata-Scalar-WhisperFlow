import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { computeAnalytics, resolveHisabQuery } from "@/lib/analytics/summary";

export async function GET(request: Request) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query")?.trim() ?? "";

  const [transactions, customers] = await Promise.all([
    prisma.transaction.findMany({
      where: { shopId: session.shopId },
      select: {
        total: true,
        paidAmount: true,
        creditAmount: true,
        type: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({
      where: { shopId: session.shopId },
      select: { balance: true },
    }),
  ]);

  const normalizedTxns = transactions.map((t) => ({
    total: Number(t.total),
    paidAmount: Number(t.paidAmount),
    creditAmount: Number(t.creditAmount),
    type: t.type,
    createdAt: t.createdAt,
  }));

  const balances = customers.map((c) => Number(c.balance));
  const { cards, dailySeries, monthlySeries } = computeAnalytics(normalizedTxns, balances);

  const hisab = query
    ? resolveHisabQuery(query, normalizedTxns, cards)
    : null;

  return NextResponse.json({
    cards,
    dailySeries,
    monthlySeries,
    hisab,
  });
}
