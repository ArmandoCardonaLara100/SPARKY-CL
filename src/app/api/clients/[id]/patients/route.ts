import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { patients, clients } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const clientId = parseInt(id);

  const result = db
    .select()
    .from(patients)
    .where(eq(patients.clientId, clientId))
    .all();

  return NextResponse.json({ patients: result });
}

export async function POST(req: NextRequest, { params }: Params) {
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

  const body = await req.json();
  const { name, notes } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Nombre del paciente requerido" }, { status: 400 });
  }

  const patient = db
    .insert(patients)
    .values({ clientId, name: name.trim(), notes: notes?.trim() || null })
    .returning()
    .get();

  return NextResponse.json({ patient }, { status: 201 });
}
