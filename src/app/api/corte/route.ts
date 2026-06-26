import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { requireAuth, isNextResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { searchParams } = req.nextUrl;
  // Default to Mexico City date to prevent UTC offset from shifting the date
  const date = searchParams.get("date") ||
    new Date().toLocaleString("sv-SE", { timeZone: "America/Mexico_City" }).slice(0, 10);
  const requestedUserId = searchParams.get("userId");

  let targetUserId = auth.id;
  if (requestedUserId && auth.role === "admin") {
    targetUserId = parseInt(requestedUserId);
  } else if (requestedUserId && parseInt(requestedUserId) !== auth.id) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const userRow = sqlite
    .prepare("SELECT id, display_name FROM users WHERE id = ?")
    .get(targetUserId) as { id: number; display_name: string } | undefined;

  if (!userRow) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const ticketsOnDate = sqlite
    .prepare(
      `SELECT t.id, t.ticket_code, t.product_name_snapshot, t.product_price_snapshot,
              c.name as client_name
       FROM tickets t
       JOIN clients c ON c.id = t.client_id
       WHERE t.created_by_user_id = ?
         AND date(t.created_at, 'localtime') = ?
         AND t.status != 'cancelled'`
    )
    .all(targetUserId, date) as Array<{
      id: number;
      ticket_code: string;
      product_name_snapshot: string;
      product_price_snapshot: number;
      client_name: string;
    }>;

  const totals: Record<string, number> = {
    cash: 0,
    credit_card: 0,
    debit_card: 0,
    transfer: 0,
  };
  let grandTotal = 0;

  const ticketsWithPayments = ticketsOnDate.map((t) => {
    const ticketPayments = sqlite
      .prepare(
        `SELECT method, SUM(amount) as total
         FROM payments
         WHERE ticket_id = ? AND paid_date = ?
         GROUP BY method`
      )
      .all(t.id, date) as Array<{ method: string; total: number }>;

    const paymentsByMethod: { method: string; amount: number }[] = [];
    for (const p of ticketPayments) {
      paymentsByMethod.push({ method: p.method, amount: p.total });
      totals[p.method] = (totals[p.method] || 0) + p.total;
      grandTotal += p.total;
    }

    return {
      ticketCode: t.ticket_code,
      clientName: t.client_name,
      productName: t.product_name_snapshot,
      amount: t.product_price_snapshot,
      payments: paymentsByMethod,
    };
  });

  const allUsers =
    auth.role === "admin"
      ? (sqlite
          .prepare("SELECT id, display_name FROM users WHERE is_active = 1 ORDER BY display_name")
          .all() as Array<{ id: number; display_name: string }>)
      : [];

  return NextResponse.json({
    userId: userRow.id,
    userName: userRow.display_name,
    date,
    tickets: ticketsWithPayments,
    totals,
    grandTotal: Math.round(grandTotal * 100) / 100,
    availableUsers: allUsers,
  });
}
