import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import type { Ticket, TicketItem, Payment, Client, Patient, Profile, Bill } from "@/types/db";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/types/db";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-badge";
import { TicketDeleteButton } from "@/components/tickets/ticket-delete-button";
import { BillForm } from "@/components/bills/bill-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId)) notFound();

  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";
  const supabase = await createClient();

  const { data: ticket } = await supabase.from("tickets").select("*").eq("id", ticketId).single();
  if (!ticket) notFound();
  const t = ticket as Ticket;

  const [{ data: client }, { data: items }, { data: payments }, { data: bill }, { data: creator }] =
    await Promise.all([
      supabase.from("clients").select("*").eq("id", t.client_id).single(),
      supabase.from("ticket_items").select("*").eq("ticket_id", ticketId).order("id"),
      supabase.from("payments").select("*").eq("ticket_id", ticketId).order("paid_at"),
      supabase.from("bills").select("*").eq("ticket_id", ticketId).maybeSingle(),
      supabase.from("profiles").select("display_name").eq("id", t.created_by_user_id).maybeSingle(),
    ]);

  const c = client as Client | null;
  const { data: patients } = c
    ? await supabase.from("patients").select("*").eq("client_id", c.id).order("created_at")
    : { data: [] };

  const pays = (payments ?? []) as Payment[];
  const paid = round2(pays.reduce((s, p) => s + Number(p.amount), 0));
  const total = Number(t.product_price_snapshot);
  const remaining = round2(Math.max(0, total - paid));
  const existingBill = bill as Bill | null;

  // receiver names for payments
  const receiverIds = [...new Set(pays.map((p) => p.received_by_user_id))];
  const { data: receivers } = receiverIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", receiverIds)
    : { data: [] };
  const receiverName = (uid: string) =>
    (receivers as Pick<Profile, "id" | "display_name">[] | null)?.find((r) => r.id === uid)
      ?.display_name ?? "—";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" nativeButton={false} render={<Link href="/tickets" />}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{t.ticket_code}</h1>
              <TicketStatusBadge status={t.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {formatDateTime(t.created_at)} · Atendió {creator?.display_name ?? "—"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {existingBill ? (
            <Button variant="outline" nativeButton={false} render={<Link href={`/bills/${existingBill.id}`} />}>
              <FileText className="h-4 w-4" />
              {existingBill.bill_code}
            </Button>
          ) : (
            t.status !== "cancelled" && (
              <BillForm
                ticketId={t.id}
                ticketCode={t.ticket_code}
                trigger={
                  <Button variant="outline">
                    <FileText className="h-4 w-4" />
                    Crear Factura
                  </Button>
                }
              />
            )
          )}
          {isAdmin && (
            <TicketDeleteButton id={t.id} ticketCode={t.ticket_code} redirectTo="/tickets" />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {c ? (
              <>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">#{c.client_number}</Badge>
                  <Link href={`/clients/${c.id}`} className="font-medium hover:underline">
                    {c.name}
                  </Link>
                </div>
                {c.phone && <p className="text-muted-foreground">{c.phone}</p>}
                <div className="pt-2">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Pacientes</p>
                  {(patients as Patient[]).length ? (
                    <ul className="mt-1 space-y-0.5">
                      {(patients as Patient[]).map((p) => (
                        <li key={p.id}>{p.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">Cliente no disponible</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conceptos</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto / Servicio</TableHead>
                    <TableHead className="text-right">Precio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(items as TicketItem[] | null)?.length ? (
                    (items as TicketItem[]).map((it) => (
                      <TableRow key={it.id}>
                        <TableCell>
                          {it.product_name}
                          {Number(it.quantity) !== 1 && (
                            <span className="text-muted-foreground"> ×{it.quantity}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(it.subtotal)}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell>{t.product_name_snapshot}</TableCell>
                      <TableCell className="text-right">{formatCurrency(total)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="mt-4 space-y-1 border-t pt-4 text-sm">
                {Number(t.discount_percent) > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Descuento</span>
                    <span>{t.discount_percent}%</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Pagado</span>
                  <span>{formatCurrency(paid)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Saldo</span>
                  <span className={remaining > 0 ? "font-semibold text-destructive" : "font-semibold"}>
                    {formatCurrency(remaining)}
                  </span>
                </div>
              </div>
              {t.notes && (
                <p className="mt-4 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                  {t.notes}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Historial de Pagos</CardTitle>
            </CardHeader>
            <CardContent>
              {pays.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Sin pagos. Los pagos se registran desde el perfil del cliente → Adeudos.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Método</TableHead>
                      <TableHead>Monto</TableHead>
                      <TableHead>Recibió</TableHead>
                      <TableHead>Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pays.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <Badge variant="secondary">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(p.amount)}</TableCell>
                        <TableCell>{receiverName(p.received_by_user_id)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDateTime(p.paid_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
