import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { computeCorte } from "@/lib/corte";
import { mexicoCityToday, formatCurrency } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/db";
import { PageHeader } from "@/components/layout/page-header";
import { CorteControls } from "@/components/corte/corte-client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function CortePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; userId?: string }>;
}) {
  const { date, userId } = await searchParams;
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const supabase = await createClient();

  const targetDate = date || mexicoCityToday();
  const targetUserId = userId && isAdmin ? userId : profile.id;

  const availableUsers = isAdmin
    ? ((
        await supabase
          .from("profiles")
          .select("id, display_name")
          .eq("is_active", true)
          .order("display_name")
      ).data ?? [])
    : [];

  const data = await computeCorte(supabase, targetDate, targetUserId);
  const methods = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

  return (
    <div>
      <PageHeader title="Corte de Caja" description={`Resumen de ${data.userName}`} />

      <CorteControls data={data} isAdmin={isAdmin} availableUsers={availableUsers} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {methods.map((m) => (
          <Card key={m}>
            <CardContent className="pt-6">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {PAYMENT_METHOD_LABELS[m]}
              </p>
              <p className="mt-1 text-xl font-bold">{formatCurrency(data.totals[m])}</p>
            </CardContent>
          </Card>
        ))}
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="pt-6">
            <p className="text-xs uppercase tracking-wide opacity-80">Total del día</p>
            <p className="mt-1 text-xl font-bold">{formatCurrency(data.grandTotal)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ticket</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Concepto</TableHead>
              <TableHead>Monto</TableHead>
              <TableHead>Pagos del día</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.tickets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  Sin tickets en esta fecha
                </TableCell>
              </TableRow>
            ) : (
              data.tickets.map((t) => (
                <TableRow key={t.ticketCode}>
                  <TableCell className="font-medium">{t.ticketCode}</TableCell>
                  <TableCell>{t.clientName}</TableCell>
                  <TableCell className="max-w-xs truncate">{t.productName}</TableCell>
                  <TableCell>{formatCurrency(t.amount)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {t.payments.length === 0 ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        t.payments.map((p, i) => (
                          <Badge key={i} variant="secondary">
                            {PAYMENT_METHOD_LABELS[p.method]}: {formatCurrency(p.amount)}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
