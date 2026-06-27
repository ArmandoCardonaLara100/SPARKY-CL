import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import type { Client, Patient, Ticket, Payment, Bill } from "@/types/db";
import { formatCurrency } from "@/lib/format";
import { PatientsPanel } from "@/components/clients/patients-panel";
import { DebtsPanel, type DebtEntry } from "@/components/clients/debts-panel";
import { ClientForm } from "@/components/clients/client-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export default async function ClientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clientId = Number(id);
  if (!Number.isInteger(clientId)) notFound();

  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();
  if (!client) notFound();
  const c = client as Client;

  const [{ data: patients }, { data: tickets }] = await Promise.all([
    supabase.from("patients").select("*").eq("client_id", clientId).order("created_at"),
    supabase
      .from("tickets")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
  ]);

  const ticketRows = (tickets ?? []) as Ticket[];
  const ticketIds = ticketRows.map((t) => t.id);

  let payments: Payment[] = [];
  let bills: Bill[] = [];
  if (ticketIds.length) {
    const [{ data: pay }, { data: bil }] = await Promise.all([
      supabase.from("payments").select("*").in("ticket_id", ticketIds).order("paid_at"),
      supabase.from("bills").select("id, bill_code, ticket_id").in("ticket_id", ticketIds),
    ]);
    payments = (pay ?? []) as Payment[];
    bills = (bil ?? []) as Bill[];
  }

  const debts: DebtEntry[] = ticketRows.map((t) => {
    const tp = payments.filter((p) => p.ticket_id === t.id);
    const paid = round2(tp.reduce((s, p) => s + Number(p.amount), 0));
    const total = Number(t.product_price_snapshot);
    return {
      ticketId: t.id,
      ticketCode: t.ticket_code,
      billCode: bills.find((b) => b.ticket_id === t.id)?.bill_code ?? null,
      total,
      paid,
      remaining: round2(Math.max(0, total - paid)),
      status: t.status,
      createdAt: t.created_at,
      payments: tp,
    };
  });

  const totalRemaining = round2(debts.reduce((s, d) => s + d.remaining, 0));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" nativeButton={false} render={<Link href="/clients" />}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">#{c.client_number}</Badge>
              <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Saldo total:{" "}
              <span className={totalRemaining > 0 ? "font-semibold text-destructive" : "font-semibold"}>
                {formatCurrency(totalRemaining)}
              </span>
            </p>
          </div>
        </div>
        <ClientForm
          client={c}
          trigger={
            <Button variant="outline">
              <Pencil className="h-4 w-4" />
              Editar
            </Button>
          }
        />
      </div>

      <Tabs defaultValue="perfil">
        <TabsList>
          <TabsTrigger value="perfil">Perfil</TabsTrigger>
          <TabsTrigger value="adeudos">Adeudos</TabsTrigger>
        </TabsList>

        <TabsContent value="perfil" className="space-y-6 pt-4">
          <Card>
            <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
              <Field label="Teléfono" value={c.phone} />
              <Field label="Email" value={c.email} />
              <Field label="Dirección" value={c.location} />
              <Field label="CURP / RFC" value={c.curp} />
              <Field label="Código Postal" value={c.codigo_postal} />
              <Field label="Régimen Fiscal" value={c.regimen_fiscal} />
            </CardContent>
          </Card>
          <PatientsPanel clientId={clientId} patients={(patients ?? []) as Patient[]} />
        </TabsContent>

        <TabsContent value="adeudos" className="pt-4">
          <DebtsPanel clientId={clientId} debts={debts} isAdmin={isAdmin} />
        </TabsContent>
      </Tabs>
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
