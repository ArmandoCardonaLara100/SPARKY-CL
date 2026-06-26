import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { tickets, ticketItems, clients } from "@/db/schema";
import { eq, and, like } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";
import { getNextCounterSync } from "@/lib/counters";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { searchParams } = req.nextUrl;
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status");
  const date = searchParams.get("date");
  const userId = searchParams.get("userId");
  const q = searchParams.get("q");

  let query = `
    SELECT t.*, c.name as client_name, c.client_number, u.display_name as created_by_name
    FROM tickets t
    JOIN clients c ON c.id = t.client_id
    JOIN users u ON u.id = t.created_by_user_id
    WHERE 1=1
  `;
  const queryParams: (string | number)[] = [];

  if (clientId) { query += " AND t.client_id = ?"; queryParams.push(parseInt(clientId)); }
  if (status) { query += " AND t.status = ?"; queryParams.push(status); }
  if (date) { query += " AND date(t.created_at, 'localtime') = ?"; queryParams.push(date); }
  if (userId) { query += " AND t.created_by_user_id = ?"; queryParams.push(parseInt(userId)); }
  if (q) { query += " AND t.ticket_code LIKE ?"; queryParams.push(`%${q}%`); }
  query += " ORDER BY t.ticket_seq DESC";

  const result = sqlite.prepare(query).all(...queryParams) as Array<{
    id: number; ticket_code: string; ticket_seq: number; client_id: number;
    client_name: string; client_number: number; created_by_user_id: number;
    created_by_name: string; product_id: number | null; product_name_snapshot: string;
    product_price_snapshot: number; discount_percent: number; status: string;
    notes: string | null; created_at: string; updated_at: string;
  }>;

  const mapped = result.map((r) => ({
    id: r.id, ticketCode: r.ticket_code, ticketSeq: r.ticket_seq,
    clientId: r.client_id, clientName: r.client_name, clientNumber: r.client_number,
    createdByUserId: r.created_by_user_id, createdByName: r.created_by_name,
    productId: r.product_id, productNameSnapshot: r.product_name_snapshot,
    productPriceSnapshot: r.product_price_snapshot, discountPercent: r.discount_percent ?? 0,
    status: r.status, notes: r.notes, createdAt: r.created_at,
  }));

  return NextResponse.json({ tickets: mapped });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  try {
    const body = await req.json();

    // Items: [{productId?, productName, unitPrice, quantity}]
    const items: { productId?: number; productName: string; unitPrice: number; quantity: number }[] =
      Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json({ error: "Se requiere al menos un producto/servicio" }, { status: 400 });
    }

    // Validate items
    for (const item of items) {
      if (!item.productName?.trim()) return NextResponse.json({ error: "Nombre de producto requerido" }, { status: 400 });
      if (isNaN(parseFloat(String(item.unitPrice))) || item.unitPrice < 0) return NextResponse.json({ error: "Precio inválido" }, { status: 400 });
      if (isNaN(parseFloat(String(item.quantity))) || item.quantity <= 0) return NextResponse.json({ error: "Cantidad inválida" }, { status: 400 });
    }

    const discountPercent = Math.min(100, Math.max(0, parseFloat(String(body.discountPercent ?? 0)) || 0));
    const { clientId, notes, ticketDate } = body;

    if (!clientId) {
      return NextResponse.json({ error: "Cliente requerido" }, { status: 400 });
    }

    const client = db.select().from(clients).where(and(eq(clients.id, clientId), eq(clients.isDeleted, false))).get();
    if (!client) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }

    // Calculate totals
    const subtotalSum = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const finalTotal = Math.round(subtotalSum * (1 - discountPercent / 100) * 100) / 100;

    // Build name snapshot: "Product A, Product B" or "Product A (x3)"
    const nameSnapshot = items.length === 1
      ? items[0].productName.trim()
      : items.map((i) => i.quantity !== 1 ? `${i.productName} ×${i.quantity}` : i.productName).join(", ");

    // Determine first productId for legacy field
    const primaryProductId = items[0]?.productId ?? null;

    // Parse custom date — must be stored as SQLite datetime (YYYY-MM-DD HH:MM:SS)
    let createdAtValue: string | undefined;
    if (ticketDate) {
      try {
        const d = new Date(ticketDate);
        // Convert to UTC ISO and strip T/Z for SQLite
        createdAtValue = d.toISOString().replace("T", " ").replace("Z", "").slice(0, 19);
      } catch {
        // fall back to DB default
      }
    }

    const newTicket = sqlite.transaction(() => {
      const seq = getNextCounterSync("ticket_seq");
      const ticketCode = `NVL${seq}`;

      const ticket = db.insert(tickets).values({
        ticketCode,
        ticketSeq: seq,
        clientId,
        createdByUserId: auth.id,
        productId: primaryProductId,
        productNameSnapshot: nameSnapshot,
        productPriceSnapshot: finalTotal,
        discountPercent,
        notes: notes?.trim() || null,
        status: "open",
        ...(createdAtValue ? { createdAt: createdAtValue } : {}),
      }).returning().get();

      // Insert line items
      for (const item of items) {
        const subtotal = Math.round(item.unitPrice * item.quantity * 100) / 100;
        sqlite.prepare(`
          INSERT INTO ticket_items (ticket_id, product_id, product_name, unit_price, quantity, subtotal)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(ticket.id, item.productId ?? null, item.productName.trim(), item.unitPrice, item.quantity, subtotal);
      }

      return ticket;
    })();

    return NextResponse.json({ ticket: newTicket }, { status: 201 });
  } catch (err) {
    console.error("Create ticket error:", err);
    return NextResponse.json({ error: "Error al crear ticket" }, { status: 500 });
  }
}
