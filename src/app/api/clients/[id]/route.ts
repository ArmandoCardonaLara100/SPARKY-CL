import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { clients, tickets, patients } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const clientId = parseInt(id);

  const client = db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.isDeleted, false)))
    .get();

  if (!client) {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  const clientPatients = db
    .select()
    .from(patients)
    .where(eq(patients.clientId, clientId))
    .all();

  return NextResponse.json({ client, patients: clientPatients });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const clientId = parseInt(id);

  const existing = db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.isDeleted, false)))
    .get();

  if (!existing) {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const { name, location, email, phone, curp, codigoPostal, regimenFiscal } = body;

  const updated = db
    .update(clients)
    .set({
      name: name?.trim() || existing.name,
      location: location?.trim() ?? existing.location,
      email: email?.trim() ?? existing.email,
      phone: phone?.trim() ?? existing.phone,
      curp: curp?.trim() ?? existing.curp,
      codigoPostal: codigoPostal?.trim() ?? existing.codigoPostal,
      regimenFiscal: regimenFiscal?.trim() ?? existing.regimenFiscal,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(clients.id, clientId))
    .returning()
    .get();

  return NextResponse.json({ client: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const clientId = parseInt(id);

  const existing = db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.isDeleted, false)))
    .get();

  if (!existing) {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  sqlite.transaction(() => {
    db.update(tickets)
      .set({ status: "cancelled", updatedAt: new Date().toISOString() })
      .where(eq(tickets.clientId, clientId))
      .run();

    db.update(clients)
      .set({ isDeleted: true, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(clients.id, clientId))
      .run();
  })();

  return NextResponse.json({ ok: true });
}
