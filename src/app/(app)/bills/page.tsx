import Link from "next/link";
import { Search, Eye } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Bill, BillStatus } from "@/types/db";
import { formatCurrency, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS: Record<BillStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  draft: { label: "Borrador", variant: "secondary" },
  issued: { label: "Emitida", variant: "default" },
  cancelled: { label: "Cancelada", variant: "outline" },
};

export default async function BillsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("bills").select("*").order("bill_seq", { ascending: false });
  if (q && q.trim()) {
    const term = q.trim();
    query = query.or(
      `bill_code.ilike.%${term}%,client_name_snapshot.ilike.%${term}%,ticket_code_snapshot.ilike.%${term}%`,
    );
  }

  const { data } = await query;
  const bills = (data ?? []) as Bill[];

  return (
    <div>
      <PageHeader title="Facturas" description="Comprobantes de venta (FL)" />

      <form className="mb-4 flex gap-2" action="/bills">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Buscar por código, cliente o ticket..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline">Buscar</Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Ticket</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No hay facturas
                </TableCell>
              </TableRow>
            ) : (
              bills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.bill_code}</TableCell>
                  <TableCell>{b.ticket_code_snapshot}</TableCell>
                  <TableCell>{b.client_name_snapshot}</TableCell>
                  <TableCell>{formatCurrency(b.total_amount)}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS[b.status].variant}>{STATUS[b.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(b.issued_at ?? b.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Ver"
                      nativeButton={false}
                      render={<Link href={`/bills/${b.id}`} />}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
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
