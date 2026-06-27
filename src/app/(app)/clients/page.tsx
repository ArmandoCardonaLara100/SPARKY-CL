import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import type { Client } from "@/types/db";
import { PageHeader } from "@/components/layout/page-header";
import { ClientForm } from "@/components/clients/client-form";
import { ClientRowActions } from "@/components/clients/client-row-actions";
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

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const profile = await getProfile();
  const isAdmin = profile?.role === "admin";

  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select("*")
    .eq("is_deleted", false)
    .order("client_number", { ascending: false });

  if (q && q.trim()) {
    const term = q.trim();
    // Also resolve clients by matching patient names.
    const { data: patientMatches } = await supabase
      .from("patients")
      .select("client_id")
      .ilike("name", `%${term}%`);
    const patientClientIds = [...new Set((patientMatches ?? []).map((p) => p.client_id))];

    const filters = [
      `name.ilike.%${term}%`,
      `phone.ilike.%${term}%`,
      `email.ilike.%${term}%`,
    ];
    if (/^\d+$/.test(term)) filters.push(`client_number.eq.${term}`);
    if (patientClientIds.length) filters.push(`id.in.(${patientClientIds.join(",")})`);
    query = query.or(filters.join(","));
  }

  const { data: clients } = await query;
  const rows = (clients ?? []) as Client[];

  return (
    <div>
      <PageHeader title="Clientes" description="Gestión de clientes y expedientes">
        <ClientForm
          trigger={
            <Button>
              <UserPlus className="h-4 w-4" />
              Nuevo Cliente
            </Button>
          }
        />
      </PageHeader>

      <form className="mb-4 flex gap-2" action="/clients">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Buscar por nombre, número, teléfono o paciente..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
        {q && (
          <Button type="button" variant="ghost" nativeButton={false} render={<Link href="/clients" />}>
            Limpiar
          </Button>
        )}
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">No.</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  {q ? "Sin resultados para la búsqueda" : "No hay clientes registrados"}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((client) => (
                <TableRow key={client.id}>
                  <TableCell>
                    <Badge variant="outline">#{client.client_number}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{client.name}</TableCell>
                  <TableCell>{client.phone || "—"}</TableCell>
                  <TableCell>{client.email || "—"}</TableCell>
                  <TableCell>{client.location || "—"}</TableCell>
                  <TableCell>
                    <ClientRowActions client={client} isAdmin={isAdmin} />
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
