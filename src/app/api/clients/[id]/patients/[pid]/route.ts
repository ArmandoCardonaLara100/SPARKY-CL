import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string; pid: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { pid } = await params;
  const patientId = parseInt(pid);

  const body = await req.json();
  const { name, notes } = body;

  const updated = db
    .update(patients)
    .set({
      name: name?.trim() || undefined,
      notes: notes?.trim() ?? undefined,
    })
    .where(eq(patients.id, patientId))
    .returning()
    .get();

  if (!updated) {
    return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ patient: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { pid } = await params;
  const patientId = parseInt(pid);

  db.delete(patients).where(eq(patients.id, patientId)).run();

  return NextResponse.json({ ok: true });
}
