import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { bills } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";
import React from "react";
import { renderToBuffer, Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";

type Params = { params: Promise<{ id: string }> };

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10 },
  header: { marginBottom: 24, borderBottomWidth: 2, borderBottomColor: "#2d6ee0", paddingBottom: 12 },
  title: { fontSize: 22, fontFamily: "Helvetica-Bold", color: "#2d6ee0", marginBottom: 4 },
  subtitle: { fontSize: 11, color: "#666" },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 6, color: "#1a1a2e", borderBottomWidth: 1, borderBottomColor: "#e0e0e0", paddingBottom: 3 },
  row: { flexDirection: "row", marginBottom: 3 },
  label: { width: 140, fontFamily: "Helvetica-Bold", color: "#555" },
  value: { flex: 1, color: "#222" },
  table: { borderWidth: 1, borderColor: "#e0e0e0", marginTop: 8 },
  tableHeader: { flexDirection: "row", backgroundColor: "#f0f4ff", padding: 6, borderBottomWidth: 1, borderBottomColor: "#e0e0e0" },
  tableRow: { flexDirection: "row", padding: 6, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  tableCell: { flex: 1 },
  tableCellBold: { flex: 1, fontFamily: "Helvetica-Bold" },
  total: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12, paddingTop: 8, borderTopWidth: 2, borderTopColor: "#2d6ee0" },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 12, marginRight: 20 },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 12, color: "#2d6ee0" },
  statusBadge: { marginTop: 16, padding: "4 10", borderRadius: 4, alignSelf: "flex-start" },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, textAlign: "center", fontSize: 8, color: "#999" },
});

function BillPDF({ bill }: { bill: typeof bills.$inferSelect }) {
  const statusColors: Record<string, string> = {
    draft: "#e65c00",
    issued: "#1a7f37",
    cancelled: "#ba1a1a",
  };
  const statusLabels: Record<string, string> = {
    draft: "Borrador",
    issued: "Emitida",
    cancelled: "Cancelada",
  };

  return React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: "LETTER", style: styles.page },
      React.createElement(
        View,
        { style: styles.header },
        React.createElement(Text, { style: styles.title }, "Sparky.CL — Factura"),
        React.createElement(Text, { style: styles.subtitle }, `${bill.billCode}  •  ${new Date(bill.createdAt).toLocaleDateString("es-MX")}`)
      ),
      React.createElement(
        View,
        { style: { flexDirection: "row", marginBottom: 8, alignItems: "center" } },
        React.createElement(Text, { style: [styles.label, { width: 60 }] }, "Estado:"),
        React.createElement(
          View,
          { style: [styles.statusBadge, { backgroundColor: statusColors[bill.status] + "20" }] },
          React.createElement(Text, { style: { color: statusColors[bill.status], fontFamily: "Helvetica-Bold", fontSize: 10 } }, statusLabels[bill.status])
        )
      ),
      React.createElement(
        View,
        { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Datos del Emisor"),
        bill.issuerName
          ? React.createElement(
              View,
              null,
              React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Nombre:"), React.createElement(Text, { style: styles.value }, bill.issuerName)),
              bill.issuerRfc && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "RFC:"), React.createElement(Text, { style: styles.value }, bill.issuerRfc)),
              bill.issuerAddress && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Dirección:"), React.createElement(Text, { style: styles.value }, bill.issuerAddress)),
              bill.issuerRegimenFiscal && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Régimen Fiscal:"), React.createElement(Text, { style: styles.value }, bill.issuerRegimenFiscal)),
              bill.issuerCodigoPostal && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Código Postal:"), React.createElement(Text, { style: styles.value }, bill.issuerCodigoPostal))
            )
          : React.createElement(Text, { style: { color: "#999", fontStyle: "italic" } }, "Datos del emisor pendientes de completar")
      ),
      React.createElement(
        View,
        { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Datos del Receptor"),
        React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Nombre:"), React.createElement(Text, { style: styles.value }, bill.clientNameSnapshot)),
        bill.clientCurpSnapshot && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "CURP:"), React.createElement(Text, { style: styles.value }, bill.clientCurpSnapshot)),
        bill.clientEmailSnapshot && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Email:"), React.createElement(Text, { style: styles.value }, bill.clientEmailSnapshot)),
        bill.clientAddressSnapshot && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Dirección:"), React.createElement(Text, { style: styles.value }, bill.clientAddressSnapshot)),
        bill.clientRegimenFiscalSnapshot && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Régimen Fiscal:"), React.createElement(Text, { style: styles.value }, bill.clientRegimenFiscalSnapshot)),
        bill.clientCodigoPostalSnapshot && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Código Postal:"), React.createElement(Text, { style: styles.value }, bill.clientCodigoPostalSnapshot))
      ),
      React.createElement(
        View,
        { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Conceptos"),
        React.createElement(
          View,
          { style: styles.table },
          React.createElement(
            View,
            { style: styles.tableHeader },
            React.createElement(Text, { style: [styles.tableCellBold, { flex: 3 }] }, "Descripción"),
            React.createElement(Text, { style: [styles.tableCellBold, { textAlign: "right" }] }, "Importe")
          ),
          React.createElement(
            View,
            { style: styles.tableRow },
            React.createElement(Text, { style: [styles.tableCell, { flex: 3 }] }, bill.productNameSnapshot),
            React.createElement(Text, { style: [styles.tableCell, { textAlign: "right" }] }, `$${bill.productPriceSnapshot.toFixed(2)}`)
          )
        ),
        React.createElement(
          View,
          { style: styles.total },
          React.createElement(Text, { style: styles.totalLabel }, "Total:"),
          React.createElement(Text, { style: styles.totalValue }, `$${bill.totalAmount.toFixed(2)}`)
        )
      ),
      React.createElement(
        View,
        { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Referencia"),
        React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Ticket:"), React.createElement(Text, { style: styles.value }, bill.ticketCodeSnapshot)),
        bill.invoiceIssuerName && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Nombre Emisor Factura:"), React.createElement(Text, { style: styles.value }, bill.invoiceIssuerName)),
        bill.invoiceReceiverName && React.createElement(View, { style: styles.row }, React.createElement(Text, { style: styles.label }, "Nombre Receptor Factura:"), React.createElement(Text, { style: styles.value }, bill.invoiceReceiverName))
      ),
      React.createElement(Text, { style: styles.footer }, `Sparky.CL — Documento generado el ${new Date().toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}`)
    )
  );
}

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const bill = db.select().from(bills).where(eq(bills.id, parseInt(id))).get();

  if (!bill) {
    return NextResponse.json({ error: "Factura no encontrada" }, { status: 404 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderToBuffer(BillPDF({ bill }) as any);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${bill.billCode}.pdf"`,
    },
  });
}
