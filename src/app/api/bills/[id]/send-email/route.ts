import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { bills } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";
import { sendEmail } from "@/lib/mailer";
import React from "react";
import { renderToBuffer, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

type Params = { params: Promise<{ id: string }> };

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10 },
  header: { marginBottom: 24, borderBottomWidth: 2, borderBottomColor: "#7A5E3A", paddingBottom: 12 },
  title: { fontSize: 22, fontFamily: "Helvetica-Bold", color: "#7A5E3A", marginBottom: 4 },
  subtitle: { fontSize: 11, color: "#666" },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 6, color: "#1a1a2e", borderBottomWidth: 1, borderBottomColor: "#e0e0e0", paddingBottom: 3 },
  row: { flexDirection: "row", marginBottom: 3 },
  label: { width: 140, fontFamily: "Helvetica-Bold", color: "#555" },
  value: { flex: 1, color: "#222" },
  total: { flexDirection: "row", justifyContent: "flex-end", marginTop: 12, paddingTop: 8, borderTopWidth: 2, borderTopColor: "#7A5E3A" },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 12, marginRight: 20 },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 12, color: "#7A5E3A" },
  footer: { position: "absolute", bottom: 30, left: 40, right: 40, textAlign: "center", fontSize: 8, color: "#999" },
});

function BillEmailPDF({ bill }: { bill: typeof bills.$inferSelect }) {
  return React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: "LETTER", style: styles.page },
      React.createElement(View, { style: styles.header },
        React.createElement(Text, { style: styles.title }, "Sparky.CL — Factura"),
        React.createElement(Text, { style: styles.subtitle }, `${bill.billCode}  •  ${new Date(bill.createdAt).toLocaleDateString("es-MX")}`)
      ),
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Datos del Emisor"),
        bill.issuerName
          ? React.createElement(View, null,
              React.createElement(View, { style: styles.row },
                React.createElement(Text, { style: styles.label }, "Nombre:"),
                React.createElement(Text, { style: styles.value }, bill.issuerName)
              ),
              bill.issuerRfc ? React.createElement(View, { style: styles.row },
                React.createElement(Text, { style: styles.label }, "RFC:"),
                React.createElement(Text, { style: styles.value }, bill.issuerRfc)
              ) : null
            )
          : React.createElement(Text, { style: { color: "#999" } }, "Datos del emisor pendientes")
      ),
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Datos del Receptor"),
        React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: styles.label }, "Nombre:"),
          React.createElement(Text, { style: styles.value }, bill.clientNameSnapshot)
        ),
        bill.clientCurpSnapshot ? React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: styles.label }, "CURP:"),
          React.createElement(Text, { style: styles.value }, bill.clientCurpSnapshot)
        ) : null,
        bill.clientRegimenFiscalSnapshot ? React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: styles.label }, "Régimen Fiscal:"),
          React.createElement(Text, { style: styles.value }, bill.clientRegimenFiscalSnapshot)
        ) : null
      ),
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "Concepto"),
        React.createElement(View, { style: styles.row },
          React.createElement(Text, { style: styles.label }, "Servicio:"),
          React.createElement(Text, { style: styles.value }, bill.productNameSnapshot)
        ),
        React.createElement(View, { style: styles.total },
          React.createElement(Text, { style: styles.totalLabel }, "Total:"),
          React.createElement(Text, { style: styles.totalValue }, `$${bill.totalAmount.toFixed(2)}`)
        )
      ),
      React.createElement(Text, { style: styles.footer },
        `Sparky.CL — Generado el ${new Date().toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}`
      )
    )
  );
}

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const billId = parseInt(id);

  const bill = db.select().from(bills).where(eq(bills.id, billId)).get();
  if (!bill) {
    return NextResponse.json({ error: "Factura no encontrada" }, { status: 404 });
  }

  const body = await req.json();
  const recipientEmail: string = body.email?.trim();

  if (!recipientEmail) {
    return NextResponse.json({ error: "Email del destinatario requerido" }, { status: 400 });
  }

  // Basic email validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    return NextResponse.json({ error: "Email inválido" }, { status: 400 });
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfBuffer = await renderToBuffer(BillEmailPDF({ bill }) as any);

    await sendEmail({
      to: recipientEmail,
      subject: `Factura ${bill.billCode} — Sparky.CL`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #7A5E3A;">Sparky.CL — Factura ${bill.billCode}</h2>
          <p>Estimado/a <strong>${bill.clientNameSnapshot}</strong>,</p>
          <p>Adjunto encontrará su factura <strong>${bill.billCode}</strong> por un total de <strong>$${bill.totalAmount.toFixed(2)}</strong>.</p>
          <p>Fecha de emisión: ${new Date(bill.createdAt).toLocaleDateString("es-MX")}</p>
          <hr style="border: 1px solid #D9CFC7; margin: 20px 0;">
          <p style="color: #888; font-size: 12px;">Este mensaje fue generado automáticamente por Sparky.CL</p>
        </div>
      `,
      attachments: [
        {
          filename: `${bill.billCode}.pdf`,
          content: Buffer.from(pdfBuffer),
          contentType: "application/pdf",
        },
      ],
    });

    return NextResponse.json({ ok: true, message: `Factura enviada a ${recipientEmail}` });
  } catch (err) {
    console.error("Send email error:", err);
    const message = err instanceof Error ? err.message : "Error al enviar email";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
