import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiSession } from "@/lib/auth/session";
import type { TransactionItemDTO } from "@/types/customer";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  const customer = await prisma.customer.findFirst({
    where: { id, shopId: session.shopId },
    include: {
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  }

  return NextResponse.json({
    customer: {
      id: customer.id,
      name: customer.name,
      balance: Number(customer.balance),
      createdAt: customer.createdAt.toISOString(),
      transactions: customer.transactions.map((t) => ({
        id: t.id,
        customerId: t.customerId,
        customerName: customer.name,
        items: Array.isArray(t.items) ? (t.items as unknown as TransactionItemDTO[]) : [],
        total: Number(t.total),
        paidAmount: Number(t.paidAmount),
        creditAmount: Number(t.creditAmount),
        type: t.type,
        createdAt: t.createdAt.toISOString(),
      })),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;

  try {
    const body = (await request.json()) as { amount?: unknown };
    const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Valid repayment amount is required." }, { status: 400 });
    }

    const existing = await prisma.customer.findFirst({
      where: { id, shopId: session.shopId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const currentBalance = Number(existing.balance);
    const nextBalance = Math.max(0, Math.round((currentBalance - amount) * 100) / 100);

    const result = await prisma.$transaction(async (tx) => {
      const updatedCustomer = await tx.customer.update({
        where: { id: existing.id },
        data: { balance: nextBalance },
      });

      const txn = await tx.transaction.create({
        data: {
          shopId: session.shopId,
          customerId: existing.id,
          items: [],
          total: amount,
          paidAmount: amount,
          creditAmount: 0,
          type: "REPAYMENT",
        },
      });

      return { updatedCustomer, txn };
    });

    return NextResponse.json({
      customer: {
        id: result.updatedCustomer.id,
        name: result.updatedCustomer.name,
        balance: Number(result.updatedCustomer.balance),
        createdAt: result.updatedCustomer.createdAt.toISOString(),
      },
      transaction: {
        id: result.txn.id,
        customerId: result.txn.customerId,
        customerName: result.updatedCustomer.name,
        items: [],
        total: Number(result.txn.total),
        paidAmount: Number(result.txn.paidAmount),
        creditAmount: 0,
        type: result.txn.type,
        createdAt: result.txn.createdAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to record repayment." }, { status: 500 });
  }
}
