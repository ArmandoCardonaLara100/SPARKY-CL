import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentMethod } from "@/types/db";

// Mexico City is fixed UTC-6 year-round (no DST since 2022).
const MX_OFFSET = "-06:00";

export type CorteTicket = {
  ticketCode: string;
  clientName: string;
  productName: string;
  amount: number;
  payments: { method: PaymentMethod; amount: number }[];
};

export type CorteData = {
  date: string;
  userId: string;
  userName: string;
  tickets: CorteTicket[];
  totals: Record<PaymentMethod, number>;
  grandTotal: number;
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

// Computes the cash cut for a given Mexico City date and user: tickets created
// that day (not cancelled) and the payments received that day on them.
export async function computeCorte(
  supabase: SupabaseClient,
  date: string,
  targetUserId: string,
): Promise<CorteData> {
  const { data: user } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", targetUserId)
    .single();

  const startUtc = new Date(`${date}T00:00:00${MX_OFFSET}`);
  const endUtc = new Date(startUtc);
  endUtc.setUTCDate(endUtc.getUTCDate() + 1);

  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, ticket_code, product_name_snapshot, product_price_snapshot, clients(name)")
    .eq("created_by_user_id", targetUserId)
    .neq("status", "cancelled")
    .gte("created_at", startUtc.toISOString())
    .lt("created_at", endUtc.toISOString())
    .order("ticket_seq", { ascending: true });

  const ticketRows =
    (tickets ?? []) as unknown as {
      id: number;
      ticket_code: string;
      product_name_snapshot: string;
      product_price_snapshot: number;
      clients: { name: string } | null;
    }[];

  const ticketIds = ticketRows.map((t) => t.id);

  let paymentRows: { ticket_id: number; method: PaymentMethod; amount: number }[] = [];
  if (ticketIds.length) {
    const { data: pays } = await supabase
      .from("payments")
      .select("ticket_id, method, amount")
      .in("ticket_id", ticketIds)
      .eq("paid_date", date);
    paymentRows = (pays ?? []) as typeof paymentRows;
  }

  const totals: Record<PaymentMethod, number> = {
    cash: 0,
    credit_card: 0,
    debit_card: 0,
    transfer: 0,
  };
  let grandTotal = 0;

  const corteTickets: CorteTicket[] = ticketRows.map((t) => {
    const byMethod = new Map<PaymentMethod, number>();
    for (const p of paymentRows.filter((p) => p.ticket_id === t.id)) {
      const amt = Number(p.amount);
      byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + amt);
      totals[p.method] += amt;
      grandTotal += amt;
    }
    return {
      ticketCode: t.ticket_code,
      clientName: t.clients?.name ?? "—",
      productName: t.product_name_snapshot,
      amount: Number(t.product_price_snapshot),
      payments: [...byMethod.entries()].map(([method, amount]) => ({
        method,
        amount: round2(amount),
      })),
    };
  });

  for (const k of Object.keys(totals) as PaymentMethod[]) totals[k] = round2(totals[k]);

  return {
    date,
    userId: targetUserId,
    userName: user?.display_name ?? "—",
    tickets: corteTickets,
    totals,
    grandTotal: round2(grandTotal),
  };
}
