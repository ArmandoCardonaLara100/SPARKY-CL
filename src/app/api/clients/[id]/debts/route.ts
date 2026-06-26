import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tickets, payments, bills } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const clientId = parseInt(id);

  const clientTickets = db
    .select()
    .from(tickets)
    .where(eq(tickets.clientId, clientId))
    .all();

  const debtEntries = clientTickets.map((ticket) => {
    const ticketPayments = db
      .select()
      .from(payments)
      .where(eq(payments.ticketId, ticket.id))
      .all();

    const paid = ticketPayments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, ticket.productPriceSnapshot - paid);

    const bill = db
      .select({ billCode: bills.billCode })
      .from(bills)
      .where(eq(bills.ticketId, ticket.id))
      .get();

    return {
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      billCode: bill?.billCode || null,
      total: ticket.productPriceSnapshot,
      paid: Math.round(paid * 100) / 100,
      remaining: Math.round(remaining * 100) / 100,
      status: ticket.status,
      createdAt: ticket.createdAt,
      payments: ticketPayments,
    };
  });

  return NextResponse.json({ debts: debtEntries });
}
