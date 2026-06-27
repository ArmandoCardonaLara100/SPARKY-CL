import Link from "next/link";
import { Plus, Search, Eye } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import type { Client, Product, TicketStatus } from "@/types/db";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { TicketForm } from "@/components/tickets/ticket-form";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-badge";
import { TicketDeleteButton } from "@/components/tickets/ticket-delete-button";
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

type Row = {
  id: number;
  ticket_code: string;
  product_name_snapshot: string;
  product_price_snapshot: number;
  status: TicketStatus;
  created_at: string;
  clients: { name: string; client_number: number } | null;
};

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "open", label: "Pendientes" },
  { value: "paid", label: "Pagados" },
  { value: "cancelled", label: "Cancelados" },
];

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";
  const supabase = await createClient();

  let query = supabase
    .from("tickets")
    .select("id, ticket_code, product_name_snapshot, product_price_snapshot, status, created_at, clients(name, client_number)")
    .order("ticket_seq", { ascending: false });

  if (status && ["open", "paid", "cancelled"].includes(status)) {
    query = query.eq("status", status);
  }
  if (q && q.trim()) query = query.ilike("ticket_code", `%${q.trim()}%`);

  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  const [{ data: clients }, { data: products }] = await Promise.all([
    supabase.from("clients").select("id, client_number, name").eq("is_deleted", false).order("client_number"),
    supabase.from("products").select("id, name, price").eq("is_active", true).order("name"),
  ]);

  return (
    <div>
      <PageHeader title="Tickets" description="Notas de venta (NVL)">
        <TicketForm
          clients={(clients ?? []) as Pick<Client, "id" | "client_number" | "name">[]}
          products={(products ?? []) as Pick<Product, "id" | "name" | "price">[]}
          trigger={
            <Button>
              <Plus className="h-4 w-4" />
              Nuevo Ticket
            </Button>
          }
        />
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form className="flex flex-1 gap-2" action="/tickets">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q ?? ""} placeholder="Buscar por código (NVL...)" className="pl-9" />
          </div>
          <Button type="submit" variant="outline">Buscar</Button>
        </form>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (status ?? "") === f.value;
          const params = new URLSearchParams();
          if (f.value) params.set("status", f.value);
          if (q) params.set("q", q);
          const href = `/tickets${params.toString() ? `?${params}` : ""}`;
          return (
            <Link key={f.value} href={href}>
              <Badge
                variant={active ? "default" : "outline"}
                className={cn("cursor-pointer", !active && "hover:bg-accent")}
              >
                {f.label}
              </Badge>
            </Link>
          );
        })}
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Concepto</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No hay tickets
                </TableCell>
              </TableRow>
            ) : (
              rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.ticket_code}</TableCell>
                  <TableCell>
                    {t.clients ? (
                      <span>
                        <Badge variant="outline" className="mr-2">#{t.clients.client_number}</Badge>
                        {t.clients.name}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{t.product_name_snapshot}</TableCell>
                  <TableCell>{formatCurrency(t.product_price_snapshot)}</TableCell>
                  <TableCell><TicketStatusBadge status={t.status} /></TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(t.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Ver"
                      nativeButton={false}
                      render={<Link href={`/tickets/${t.id}`} />}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {isAdmin && <TicketDeleteButton id={t.id} ticketCode={t.ticket_code} />}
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
