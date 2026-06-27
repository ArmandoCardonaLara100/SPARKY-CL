import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Bill, BillStatus } from "@/types/db";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { SendBillEmail } from "@/components/bills/send-bill-email";
import { IssueBillButton } from "@/components/bills/issue-bill-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS: Record<BillStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  draft: { label: "Borrador", variant: "secondary" },
  issued: { label: "Emitida", variant: "default" },
  cancelled: { label: "Cancelada", variant: "outline" },
};

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const billId = Number(id);
  if (!Number.isInteger(billId)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.from("bills").select("*").eq("id", billId).single();
  if (!data) notFound();
  const b = data as Bill;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" nativeButton={false} render={<Link href="/bills" />}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{b.bill_code}</h1>
              <Badge variant={STATUS[b.status].variant}>{STATUS[b.status].label}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Ticket {b.ticket_code_snapshot} · {formatDateTime(b.issued_at ?? b.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {b.status === "draft" && <IssueBillButton id={b.id} />}
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href={`/api/bills/${b.id}/pdf`} target="_blank" rel="noopener noreferrer" />}
          >
            <Download className="h-4 w-4" />
            PDF
          </Button>
          <SendBillEmail billId={b.id} defaultEmail={b.client_email_snapshot} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Datos del Cliente</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" value={b.client_name_snapshot} />
          <Field label="CURP / RFC" value={b.client_curp_snapshot} />
          <Field label="Email" value={b.client_email_snapshot} />
          <Field label="Dirección" value={b.client_address_snapshot} />
          <Field label="Código Postal" value={b.client_codigo_postal_snapshot} />
          <Field label="Régimen Fiscal" value={b.client_regimen_fiscal_snapshot} />
          {b.invoice_issuer_name && <Field label="Emisor" value={b.invoice_issuer_name} />}
          {b.invoice_receiver_name && <Field label="Receptor" value={b.invoice_receiver_name} />}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Concepto</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <span>{b.product_name_snapshot}</span>
            <span>{formatCurrency(b.product_price_snapshot)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t pt-3 text-lg font-semibold">
            <span>Total</span>
            <span>{formatCurrency(b.total_amount)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || "—"}</p>
    </div>
  );
}
