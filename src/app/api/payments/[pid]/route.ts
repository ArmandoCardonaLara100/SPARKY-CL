import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ pid: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { pid } = await params;
  const paymentId = parseInt(pid);

  const existing = db
    .select()
    .from(payments)
    .where(eq(payments.id, paymentId))
    .get();

  if (!existing) {
    return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const { method, amount, notes } = body;

  const updated = db
    .update(payments)
    .set({
      method: method ?? existing.method,
      amount: amount !== undefined ? parseFloat(amount) : existing.amount,
      notes: notes !== undefined ? notes?.trim() || null : existing.notes,
    })
    .where(eq(payments.id, paymentId))
    .returning()
    .get();

  return NextResponse.json({ payment: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { pid } = await params;
  const paymentId = parseInt(pid);

  db.delete(payments).where(eq(payments.id, paymentId)).run();

  return NextResponse.json({ ok: true });
}
