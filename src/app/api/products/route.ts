import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole, isNextResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (isNextResponse(auth)) return auth;

  const result = db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .all();

  return NextResponse.json({ products: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const body = await req.json();
  const { name, price } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Nombre del producto requerido" }, { status: 400 });
  }
  if (isNaN(parseFloat(price)) || parseFloat(price) < 0) {
    return NextResponse.json({ error: "Precio válido requerido" }, { status: 400 });
  }

  const product = db
    .insert(products)
    .values({ name: name.trim(), price: parseFloat(price) })
    .returning()
    .get();

  return NextResponse.json({ product }, { status: 201 });
}
