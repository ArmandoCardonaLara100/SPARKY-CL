import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, isNextResponse } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const productId = parseInt(id);

  const existing = db.select().from(products).where(eq(products.id, productId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const { name, price } = body;

  const updated = db
    .update(products)
    .set({
      name: name?.trim() || existing.name,
      price: price !== undefined ? parseFloat(price) : existing.price,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(products.id, productId))
    .returning()
    .get();

  return NextResponse.json({ product: updated });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const productId = parseInt(id);

  db.update(products)
    .set({ isActive: false, updatedAt: new Date().toISOString() })
    .where(eq(products.id, productId))
    .run();

  return NextResponse.json({ ok: true });
}
