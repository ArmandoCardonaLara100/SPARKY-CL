import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole, isNextResponse } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const result = db
    .select({
      id: users.id,
      username: users.username,
      role: users.role,
      displayName: users.displayName,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users)
    .all();

  return NextResponse.json({ users: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin"]);
  if (isNextResponse(auth)) return auth;

  const body = await req.json();
  const { username, password, displayName, role } = body;

  if (!username?.trim() || !password || !displayName?.trim()) {
    return NextResponse.json(
      { error: "Usuario, contraseña y nombre requeridos" },
      { status: 400 }
    );
  }

  const existing = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username.trim()))
    .get();

  if (existing) {
    return NextResponse.json({ error: "El nombre de usuario ya existe" }, { status: 409 });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const newUser = db
    .insert(users)
    .values({
      username: username.trim(),
      passwordHash,
      displayName: displayName.trim(),
      role: role === "admin" ? "admin" : "employee",
    })
    .returning({
      id: users.id,
      username: users.username,
      role: users.role,
      displayName: users.displayName,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .get();

  return NextResponse.json({ user: newUser }, { status: 201 });
}
