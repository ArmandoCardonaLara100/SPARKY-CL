import { NextRequest, NextResponse } from "next/server";
import { sqlite } from "@/db";
import { requireAuth, isNextResponse } from "@/lib/auth";
import React from "react";
import { renderToBuffer, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10 },
  header: { marginBottom: 20, borderBottomWidth: 2, borderBottomColor: "#2d6ee0", paddingBottom: 12 },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#2d6ee0", marginBottom: 4 },
  subtitle: { fontSize: 10, color: "#666" },
  section: { marginBottom: 14 },
  sectionTitle: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 6, backgroundColor: "#f0f4ff", padding: "4 6", borderRadius: 3 },
  table: { borderWidth: 1, borderColor: "#e0e0e0" },
  tableHeader: { flexDirection: "row", backgroundColor: "#2d6ee0", padding: 5 },
  tableRow: { flexDirection: "row", padding: 5, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  tableRowAlt: { flexDirection: "row", padding: 5, borderBottomWidth: 1, borderBottomColor: "#f0f0f0", backgroundColor: "#fafbff" },
  th: { color: "white", fontFamily: "Helvetica-Bold", fontSize: 9 },
  td: { fontSize: 9 },
  col1: { flex: 2 },
  col2: { flex: 3 },
  col3: { flex: 2 },
  col4: { flex: 2, textAlign: "right" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  summaryLabel: { color: "#555", fontSize: 10 },
  summaryValue: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, marginTop: 4, borderTopWidth: 2, borderTopColor: "#2d6ee0" },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 13, color: "#2d6ee0" },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 13, color: "#2d6ee0" },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, textAlign: "center", fontSize: 8, color: "#999" },
});

const METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  credit_card: "Tarjeta de Crédito",
  debit_card: "Tarjeta de Débito",
  transfer: "Transferencia",
};

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { searchParams } = req.nextUrl;
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const requestedUserId = searchParams.get("userId");

  let targetUserId = auth.id;
  if (requestedUserId && auth.role === "admin") {
    targetUserId = parseInt(requestedUserId);
  }

  const userRow = sqlite
    .prepare("SELECT id, display_name FROM users WHERE id = ?")
    .get(targetUserId) as { id: number; display_name: string } | undefined;

  if (!userRow) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const ticketsOnDate = sqlite
    .prepare(
      `SELECT t.id, t.ticket_code, t.product_name_snapshot, t.product_price_snapshot, c.name as client_name
       FROM tickets t
       JOIN clients c ON c.id = t.client_id
       WHERE t.created_by_user_id = ?
         AND date(t.created_at, 'localtime') = ?
         AND t.status != 'cancelled'`
    )
    .all(targetUserId, date) as Array<{
      id: number; ticket_code: string; product_name_snapshot: string; product_price_snapshot: number; client_name: string;
    }>;

  const totals: Record<string, number> = { cash: 0, credit_card: 0, debit_card: 0, transfer: 0 };
  let grandTotal = 0;

  const rows = ticketsOnDate.map((t, i) => {
    const pms = sqlite
      .prepare(`SELECT method, SUM(amount) as total FROM payments WHERE ticket_id = ? AND paid_date = ? GROUP BY method`)
      .all(t.id, date) as Array<{ method: string; total: number }>;

    const paymentStr = pms.map((p) => `${METHOD_LABELS[p.method] || p.method}: $${p.total.toFixed(2)}`).join(", ");
    for (const p of pms) {
      totals[p.method] = (totals[p.method] || 0) + p.total;
      grandTotal += p.total;
    }

    return { index: i + 1, ticketCode: t.ticket_code, clientName: t.client_name, productName: t.product_name_snapshot, amount: t.product_price_snapshot, paymentStr };
  });

  const dateFormatted = new Date(date + "T12:00:00").toLocaleDateString("es-MX", {
    year: "numeric", month: "long", day: "numeric",
  });

  const pdfBuffer = await renderToBuffer(
    React.createElement(
      Document,
      null,
      React.createElement(
        Page,
        { size: "LETTER", style: styles.page },
        React.createElement(
          View,
          { style: styles.header },
          React.createElement(Text, { style: styles.title }, "Corte de Caja — Sparky.CL"),
          React.createElement(Text, { style: styles.subtitle }, `Usuario: ${userRow.display_name}   •   Fecha: ${dateFormatted}`)
        ),
        React.createElement(
          View,
          { style: styles.section },
          React.createElement(Text, { style: styles.sectionTitle }, `Tickets del día (${rows.length})`),
          React.createElement(
            View,
            { style: styles.table },
            React.createElement(
              View,
              { style: styles.tableHeader },
              React.createElement(Text, { style: [styles.th, styles.col1] }, "#"),
              React.createElement(Text, { style: [styles.th, styles.col2] }, "Cliente"),
              React.createElement(Text, { style: [styles.th, styles.col3] }, "Producto"),
              React.createElement(Text, { style: [styles.th, styles.col4] }, "Monto")
            ),
            ...rows.map((r, i) =>
              React.createElement(
                View,
                { style: i % 2 === 0 ? styles.tableRow : styles.tableRowAlt, key: r.ticketCode },
                React.createElement(Text, { style: [styles.td, styles.col1] }, `${r.ticketCode}`),
                React.createElement(Text, { style: [styles.td, styles.col2] }, r.clientName),
                React.createElement(Text, { style: [styles.td, styles.col3] }, r.productName),
                React.createElement(Text, { style: [styles.td, styles.col4] }, `$${r.amount.toFixed(2)}`)
              )
            )
          )
        ),
        React.createElement(
          View,
          { style: styles.section },
          React.createElement(Text, { style: styles.sectionTitle }, "Resumen por Forma de Pago"),
          ...Object.entries(totals).map(([method, total]) =>
            React.createElement(
              View,
              { style: styles.summaryRow, key: method },
              React.createElement(Text, { style: styles.summaryLabel }, METHOD_LABELS[method] || method),
              React.createElement(Text, { style: styles.summaryValue }, `$${total.toFixed(2)}`)
            )
          ),
          React.createElement(
            View,
            { style: styles.totalRow },
            React.createElement(Text, { style: styles.totalLabel }, "TOTAL"),
            React.createElement(Text, { style: styles.totalValue }, `$${grandTotal.toFixed(2)}`)
          )
        ),
        React.createElement(Text, { style: styles.footer }, `Generado el ${new Date().toLocaleString("es-MX")}  •  Sparky.CL`)
      )
    )
  );

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="corte-${date}-${userRow.display_name}.pdf"`,
    },
  });
}
