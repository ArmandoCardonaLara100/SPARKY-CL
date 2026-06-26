import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, isNextResponse } from "@/lib/auth";
import bcrypt from "bcryptjs";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const { id } = await params;
  const userId = parseInt(id);

  const existing = db.select().from(users).where(eq(users.id, userId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const body = await req.json();
  const { displayName, role, isActive, password } = body;

  const updateData: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };

  if (displayName !== undefined) updateData.displayName = displayName.trim();
  if (role !== undefined) updateData.role = role;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (password) updateData.passwordHash = bcrypt.hashSync(password, 10);

  const updated = db
    .update(users)
    .set(updateData)
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      username: users.username,
      role: users.role,
      displayName: users.displayName,
      isActive: users.isActive,
    })
    .get();

  return NextResponse.json({ user: updated });
}
