import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";
import type { TransactionItemDTO } from "@/types/customer";
import type { SaveTransactionInput } from "@/types/transaction";

export async function GET(request: Request) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get("customerId")?.trim() || undefined;
  const limitParam = Number(searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 200) : 50;

  const txns = await prisma.transaction.findMany({
    where: {
      shopId: session.shopId,
      ...(customerId ? { customerId } : {}),
    },
    include: {
      customer: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json({
    transactions: txns.map((t) => ({
      id: t.id,
      customerId: t.customerId,
      customerName: t.customer?.name ?? null,
      items: Array.isArray(t.items) ? (t.items as unknown as TransactionItemDTO[]) : [],
      total: Number(t.total),
      paidAmount: Number(t.paidAmount),
      creditAmount: Number(t.creditAmount),
      type: t.type,
      createdAt: t.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  try {
    const body = (await request.json()) as Partial<SaveTransactionInput>;
    const type = body.type === "REPAYMENT" ? "REPAYMENT" : "SALE";
    const total = Number(body.total ?? 0);
    const paidAmount = Number(body.paidAmount ?? 0);
    const creditAmount = Number(body.creditAmount ?? 0);
    const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
    const items = Array.isArray(body.items) ? body.items : [];
    const rateUpdates = Array.isArray(body.rateUpdates) ? body.rateUpdates : [];

    if (!Number.isFinite(total) || total <= 0) {
      return NextResponse.json({ error: "Transaction total must be positive." }, { status: 400 });
    }

    if ((creditAmount > 0 || type === "REPAYMENT") && !customerName) {
      return NextResponse.json({ error: "Customer name is required for udhaar/repayment." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      let customer = customerName
        ? await tx.customer.findFirst({
            where: {
              shopId: session.shopId,
              name: { equals: customerName, mode: "insensitive" },
            },
          })
        : null;

      if (customerName && !customer) {
        customer = await tx.customer.create({
          data: {
            shopId: session.shopId,
            name: customerName,
            balance: 0,
          },
        });
      }

      let updatedBalance: number | null = customer ? Number(customer.balance) : null;

      if (customer && type === "SALE" && creditAmount > 0) {
        const nextBalance = Math.round((Number(customer.balance) + creditAmount) * 100) / 100;
        const updated = await tx.customer.update({
          where: { id: customer.id },
          data: { balance: nextBalance },
        });
        updatedBalance = Number(updated.balance);
      } else if (customer && type === "REPAYMENT") {
        const nextBalance = Math.max(
          0,
          Math.round((Number(customer.balance) - paidAmount) * 100) / 100
        );
        const updated = await tx.customer.update({
          where: { id: customer.id },
          data: { balance: nextBalance },
        });
        updatedBalance = Number(updated.balance);
      }

      const txn = await tx.transaction.create({
        data: {
          shopId: session.shopId,
          customerId: customer?.id ?? null,
          items: items as unknown as object,
          total,
          paidAmount,
          creditAmount,
          type,
        },
      });

      for (const r of rateUpdates) {
        if (!r.itemName || !Number.isFinite(r.lastRate) || r.lastRate <= 0) continue;
        const key = r.itemName.trim().toLowerCase();
        await tx.itemRate.upsert({
          where: {
            shopId_itemName: {
              shopId: session.shopId,
              itemName: key,
            },
          },
          update: {
            lastRate: r.lastRate,
            unit: r.unit || "pcs",
          },
          create: {
            shopId: session.shopId,
            itemName: key,
            lastRate: r.lastRate,
            unit: r.unit || "pcs",
          },
        });
      }

      return { txn, customer, updatedBalance };
    });

    return NextResponse.json(
      {
        transaction: {
          id: result.txn.id,
          customerId: result.txn.customerId,
          customerName: result.customer?.name ?? null,
          items,
          total: Number(result.txn.total),
          paidAmount: Number(result.txn.paidAmount),
          creditAmount: Number(result.txn.creditAmount),
          type: result.txn.type,
          createdAt: result.txn.createdAt.toISOString(),
        },
        customerBalance: result.updatedBalance,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to save transaction." }, { status: 500 });
  }
}
