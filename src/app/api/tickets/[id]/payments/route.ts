import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { payments, tickets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const ticketId = parseInt(id);

  const result = db
    .select()
    .from(payments)
    .where(eq(payments.ticketId, ticketId))
    .all();

  return NextResponse.json({ payments: result });
}

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const ticketId = parseInt(id);

  const ticket = db
    .select()
    .from(tickets)
    .where(eq(tickets.id, ticketId))
    .get();

  if (!ticket) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const { method, amount, notes } = body;

  if (!method || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    return NextResponse.json(
      { error: "Método de pago y monto válido requeridos" },
      { status: 400 }
    );
  }

  const validMethods = ["cash", "credit_card", "debit_card", "transfer"];
  if (!validMethods.includes(method)) {
    return NextResponse.json({ error: "Método de pago inválido" }, { status: 400 });
  }

  const now = new Date();
  const paidDate = now.toISOString().slice(0, 10);

  const payment = db
    .insert(payments)
    .values({
      ticketId,
      method,
      amount: parseFloat(amount),
      receivedByUserId: auth.id,
      paidAt: now.toISOString(),
      paidDate,
      notes: notes?.trim() || null,
    })
    .returning()
    .get();

  const allPayments = db.select().from(payments).where(eq(payments.ticketId, ticketId)).all();
  const totalPaid = allPayments.reduce((s, p) => s + p.amount, 0);

  if (totalPaid >= ticket.productPriceSnapshot) {
    db.update(tickets)
      .set({ status: "paid", updatedAt: new Date().toISOString() })
      .where(eq(tickets.id, ticketId))
      .run();
  }

  return NextResponse.json({ payment }, { status: 201 });
}
