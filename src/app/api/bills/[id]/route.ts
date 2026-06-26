import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { bills } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const bill = db.select().from(bills).where(eq(bills.id, parseInt(id))).get();

  if (!bill) {
    return NextResponse.json({ error: "Factura no encontrada" }, { status: 404 });
  }

  return NextResponse.json({ bill });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const billId = parseInt(id);

  const existing = db.select().from(bills).where(eq(bills.id, billId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Factura no encontrada" }, { status: 404 });
  }

  const body = await req.json();
  const {
    status,
    issuerName,
    issuerRfc,
    issuerAddress,
    issuerRegimenFiscal,
    issuerCodigoPostal,
    invoiceIssuerName,
    invoiceReceiverName,
  } = body;

  const updated = db
    .update(bills)
    .set({
      status: status ?? existing.status,
      issuerName: issuerName !== undefined ? issuerName?.trim() || null : existing.issuerName,
      issuerRfc: issuerRfc !== undefined ? issuerRfc?.trim() || null : existing.issuerRfc,
      issuerAddress: issuerAddress !== undefined ? issuerAddress?.trim() || null : existing.issuerAddress,
      issuerRegimenFiscal: issuerRegimenFiscal !== undefined ? issuerRegimenFiscal?.trim() || null : existing.issuerRegimenFiscal,
      issuerCodigoPostal: issuerCodigoPostal !== undefined ? issuerCodigoPostal?.trim() || null : existing.issuerCodigoPostal,
      invoiceIssuerName: invoiceIssuerName !== undefined ? invoiceIssuerName?.trim() || null : existing.invoiceIssuerName,
      invoiceReceiverName: invoiceReceiverName !== undefined ? invoiceReceiverName?.trim() || null : existing.invoiceReceiverName,
      issuedAt: status === "issued" && !existing.issuedAt ? new Date().toISOString() : existing.issuedAt,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(bills.id, billId))
    .returning()
    .get();

  return NextResponse.json({ bill: updated });
}
