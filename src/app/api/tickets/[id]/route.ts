import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { tickets, payments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const ticketId = parseInt(id);

  const ticket = db.select().from(tickets).where(eq(tickets.id, ticketId)).get();
  if (!ticket) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  // Client info (name, clientNumber, email)
  const client = sqlite
    .prepare("SELECT id, name, client_number, email FROM clients WHERE id = ?")
    .get(ticket.clientId) as { id: number; name: string; client_number: number; email: string | null } | undefined;

  // Patients for this client
  const patients = sqlite
    .prepare("SELECT id, name, notes FROM patients WHERE client_id = ? ORDER BY id")
    .all(ticket.clientId) as { id: number; name: string; notes: string | null }[];

  // Line items
  const items = sqlite
    .prepare("SELECT * FROM ticket_items WHERE ticket_id = ? ORDER BY id")
    .all(ticketId) as {
      id: number; ticket_id: number; product_id: number | null;
      product_name: string; unit_price: number; quantity: number;
      subtotal: number; created_at: string;
    }[];

  const ticketPayments = db.select().from(payments).where(eq(payments.ticketId, ticketId)).all();

  const paid = ticketPayments.reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, ticket.productPriceSnapshot - paid);

  return NextResponse.json({
    ticket: {
      ...ticket,
      clientName: client?.name,
      clientNumber: client?.client_number,
      clientEmail: client?.email,
      patients,
      items: items.map((i) => ({
        id: i.id,
        ticketId: i.ticket_id,
        productId: i.product_id,
        productName: i.product_name,
        unitPrice: i.unit_price,
        quantity: i.quantity,
        subtotal: i.subtotal,
      })),
    },
    payments: ticketPayments,
    summary: { paid: Math.round(paid * 100) / 100, remaining: Math.round(remaining * 100) / 100 },
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const ticketId = parseInt(id);

  const existing = db.select().from(tickets).where(eq(tickets.id, ticketId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const updated = db
    .update(tickets)
    .set({
      status: body.status ?? existing.status,
      notes: body.notes !== undefined ? body.notes?.trim() || null : existing.notes,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(tickets.id, ticketId))
    .returning()
    .get();

  return NextResponse.json({ ticket: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const ticketId = parseInt(id);

  const existing = db.select().from(tickets).where(eq(tickets.id, ticketId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  db.delete(tickets).where(eq(tickets.id, ticketId)).run();
  return NextResponse.json({ ok: true });
}
