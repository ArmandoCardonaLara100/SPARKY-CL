import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { bills, tickets, clients } from "@/db/schema";
import { eq, like, or } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";
import { getNextCounterSync } from "@/lib/counters";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q") || "";

  let result;
  if (q) {
    result = db
      .select()
      .from(bills)
      .where(
        or(
          like(bills.billCode, `%${q}%`),
          like(bills.clientNameSnapshot, `%${q}%`),
          like(bills.ticketCodeSnapshot, `%${q}%`)
        )
      )
      .all();
  } else {
    result = db.select().from(bills).all();
  }

  return NextResponse.json({ bills: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  try {
    const body = await req.json();
    const { ticketId, invoiceIssuerName, invoiceReceiverName } = body;

    if (!ticketId) {
      return NextResponse.json({ error: "Ticket requerido" }, { status: 400 });
    }

    const ticket = db
      .select()
      .from(tickets)
      .where(eq(tickets.id, parseInt(ticketId)))
      .get();

    if (!ticket) {
      return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
    }

    const client = db
      .select()
      .from(clients)
      .where(eq(clients.id, ticket.clientId))
      .get();

    if (!client) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }

    const newBill = sqlite.transaction(() => {
      const seq = getNextCounterSync("bill_seq");
      const billCode = `FL${seq}`;

      return db
        .insert(bills)
        .values({
          billCode,
          billSeq: seq,
          ticketId: ticket.id,
          ticketCodeSnapshot: ticket.ticketCode,
          clientIdRef: client.id,
          clientNameSnapshot: client.name,
          clientCurpSnapshot: client.curp,
          clientEmailSnapshot: client.email,
          clientAddressSnapshot: client.location,
          clientRegimenFiscalSnapshot: client.regimenFiscal,
          clientCodigoPostalSnapshot: client.codigoPostal,
          productNameSnapshot: ticket.productNameSnapshot,
          productPriceSnapshot: ticket.productPriceSnapshot,
          invoiceIssuerName: invoiceIssuerName?.trim() || null,
          invoiceReceiverName: invoiceReceiverName?.trim() || null,
          totalAmount: ticket.productPriceSnapshot,
          createdByUserId: auth.id,
          status: "draft",
        })
        .returning()
        .get();
    })();

    return NextResponse.json({ bill: newBill }, { status: 201 });
  } catch (err) {
    console.error("Create bill error:", err);
    return NextResponse.json({ error: "Error al crear factura" }, { status: 500 });
  }
}
