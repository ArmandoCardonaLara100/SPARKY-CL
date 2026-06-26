import { NextRequest, NextResponse } from "next/server";
import { db, sqlite } from "@/db";
import { clients, patients } from "@/db/schema";
import { eq, or, like, and } from "drizzle-orm";
import { getAuthUser, isNextResponse, requireAuth } from "@/lib/auth";
import { getNextCounterSync } from "@/lib/counters";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q") || "";

  let result;
  if (q) {
    const clientsByField = db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.isDeleted, false),
          or(
            like(clients.name, `%${q}%`),
            like(clients.phone, `%${q}%`)
          )
        )
      )
      .all();

    const isNumeric = /^\d+$/.test(q);
    const byNumber = isNumeric
      ? db
          .select()
          .from(clients)
          .where(and(eq(clients.isDeleted, false), eq(clients.clientNumber, parseInt(q))))
          .all()
      : [];

    const byPatient = sqlite
      .prepare(
        `SELECT DISTINCT c.* FROM clients c
         JOIN patients p ON p.client_id = c.id
         WHERE c.is_deleted = 0 AND p.name LIKE ?`
      )
      .all(`%${q}%`) as typeof clientsByField;

    const seen = new Set<number>();
    result = [...byNumber, ...clientsByField, ...byPatient].filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  } else {
    result = db
      .select()
      .from(clients)
      .where(eq(clients.isDeleted, false))
      .all();
  }

  return NextResponse.json({ clients: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  try {
    const body = await req.json();
    const { name, location, email, phone, curp, codigoPostal, regimenFiscal } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: "Nombre requerido" }, { status: 400 });
    }

    const newClient = sqlite.transaction(() => {
      const clientNumber = getNextCounterSync("client_number");
      const result = db
        .insert(clients)
        .values({
          clientNumber,
          name: name.trim(),
          location: location?.trim() || null,
          email: email?.trim() || null,
          phone: phone?.trim() || null,
          curp: curp?.trim() || null,
          codigoPostal: codigoPostal?.trim() || null,
          regimenFiscal: regimenFiscal?.trim() || null,
        })
        .returning()
        .get();
      return result;
    })();

    return NextResponse.json({ client: newClient }, { status: 201 });
  } catch (err) {
    console.error("Create client error:", err);
    return NextResponse.json({ error: "Error al crear cliente" }, { status: 500 });
  }
}
