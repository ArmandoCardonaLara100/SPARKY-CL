import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import type { CorteData } from "@/lib/corte";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/db";

const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#2b2017" },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#6f5536",
    paddingBottom: 10,
    marginBottom: 16,
  },
  brand: { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#6f5536" },
  sub: { fontSize: 10, color: "#6b5d4f", marginTop: 2 },
  totalsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  totalBox: {
    borderWidth: 1,
    borderColor: "#d9cfc7",
    borderRadius: 4,
    padding: 8,
    width: "23%",
  },
  totalLabel: { fontSize: 8, color: "#6b5d4f" },
  totalValue: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 2 },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#6f5536",
    color: "#faf7f2",
    padding: 10,
    borderRadius: 4,
    marginBottom: 16,
  },
  grandText: { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#faf7f2" },
  th: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#6f5536",
    paddingBottom: 4,
    marginBottom: 4,
    fontFamily: "Helvetica-Bold",
  },
  tr: {
    flexDirection: "row",
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e4dcd3",
  },
  c1: { width: "18%" },
  c2: { width: "32%" },
  c3: { width: "25%" },
  c4: { width: "25%", textAlign: "right" },
});

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00`).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function CorteDocument({ data }: { data: CorteData }) {
  const methods = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>Sparky.CL — Corte de Caja</Text>
          <Text style={styles.sub}>
            {data.userName} · {fmtDate(data.date)}
          </Text>
        </View>

        <View style={styles.totalsRow}>
          {methods.map((m) => (
            <View key={m} style={styles.totalBox}>
              <Text style={styles.totalLabel}>{PAYMENT_METHOD_LABELS[m]}</Text>
              <Text style={styles.totalValue}>{currency.format(data.totals[m])}</Text>
            </View>
          ))}
        </View>

        <View style={styles.grand}>
          <Text style={styles.grandText}>Total del día</Text>
          <Text style={styles.grandText}>{currency.format(data.grandTotal)}</Text>
        </View>

        <View style={styles.th}>
          <Text style={styles.c1}>Ticket</Text>
          <Text style={styles.c2}>Cliente</Text>
          <Text style={styles.c3}>Concepto</Text>
          <Text style={styles.c4}>Monto</Text>
        </View>
        {data.tickets.length === 0 ? (
          <Text style={styles.sub}>Sin tickets en esta fecha.</Text>
        ) : (
          data.tickets.map((t) => (
            <View key={t.ticketCode} style={styles.tr}>
              <Text style={styles.c1}>{t.ticketCode}</Text>
              <Text style={styles.c2}>{t.clientName}</Text>
              <Text style={styles.c3}>{t.productName}</Text>
              <Text style={styles.c4}>{currency.format(t.amount)}</Text>
            </View>
          ))
        )}
      </Page>
    </Document>
  );
}
