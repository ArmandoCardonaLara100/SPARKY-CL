import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import type { Bill } from "@/types/db";

const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica", color: "#2b2017" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 2,
    borderBottomColor: "#6f5536",
    paddingBottom: 12,
    marginBottom: 20,
  },
  brand: { fontSize: 22, fontFamily: "Helvetica-Bold", color: "#6f5536" },
  brandSub: { fontSize: 9, color: "#6b5d4f", marginTop: 2 },
  billMeta: { textAlign: "right" },
  billCode: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  section: { marginBottom: 16 },
  sectionTitle: {
    fontSize: 9,
    color: "#6b5d4f",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  label: { color: "#6b5d4f" },
  conceptBox: {
    borderWidth: 1,
    borderColor: "#d9cfc7",
    borderRadius: 4,
    padding: 12,
    marginTop: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#d9cfc7",
    marginTop: 8,
    paddingTop: 8,
  },
  total: { fontSize: 16, fontFamily: "Helvetica-Bold", color: "#6f5536" },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 8,
    color: "#9c8e80",
    borderTopWidth: 1,
    borderTopColor: "#e4dcd3",
    paddingTop: 8,
  },
});

function fmtDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function BillDocument({ bill }: { bill: Bill }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>Sparky.CL</Text>
            <Text style={styles.brandSub}>Comprobante de venta</Text>
          </View>
          <View style={styles.billMeta}>
            <Text style={styles.billCode}>{bill.bill_code}</Text>
            <Text style={styles.brandSub}>Ticket: {bill.ticket_code_snapshot}</Text>
            <Text style={styles.brandSub}>Fecha: {fmtDate(bill.issued_at ?? bill.created_at)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cliente</Text>
          <Text>{bill.client_name_snapshot}</Text>
          {bill.client_curp_snapshot ? <Text style={styles.label}>CURP/RFC: {bill.client_curp_snapshot}</Text> : null}
          {bill.client_address_snapshot ? <Text style={styles.label}>{bill.client_address_snapshot}</Text> : null}
          {bill.client_codigo_postal_snapshot ? <Text style={styles.label}>C.P. {bill.client_codigo_postal_snapshot}</Text> : null}
          {bill.client_regimen_fiscal_snapshot ? <Text style={styles.label}>Régimen: {bill.client_regimen_fiscal_snapshot}</Text> : null}
          {bill.client_email_snapshot ? <Text style={styles.label}>{bill.client_email_snapshot}</Text> : null}
        </View>

        {(bill.invoice_issuer_name || bill.invoice_receiver_name) ? (
          <View style={styles.section}>
            {bill.invoice_issuer_name ? (
              <View style={styles.row}>
                <Text style={styles.label}>Emisor</Text>
                <Text>{bill.invoice_issuer_name}</Text>
              </View>
            ) : null}
            {bill.invoice_receiver_name ? (
              <View style={styles.row}>
                <Text style={styles.label}>Receptor</Text>
                <Text>{bill.invoice_receiver_name}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Concepto</Text>
          <View style={styles.conceptBox}>
            <View style={styles.row}>
              <Text>{bill.product_name_snapshot}</Text>
              <Text>{currency.format(Number(bill.product_price_snapshot))}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.total}>Total</Text>
              <Text style={styles.total}>{currency.format(Number(bill.total_amount))}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>
          Este documento es un comprobante interno de venta y no constituye un CFDI.
        </Text>
      </Page>
    </Document>
  );
}
