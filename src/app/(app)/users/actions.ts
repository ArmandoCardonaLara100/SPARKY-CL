"use server";

import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { userSchema } from "@/lib/schemas";
import type { ActionResult } from "@/lib/action-result";

// Synthetic email so the username-based UX works on top of Supabase Auth.
function emailForUsername(username: string) {
  return `${username.toLowerCase()}@sparky.local`;
}

async function ensureAdmin(): Promise<string | null> {
  const me = await getProfile();
  if (!me || me.role !== "admin") return "Solo administradores";
  return null;
}

export async function createUserAction(raw: unknown): Promise<ActionResult> {
  const guard = await ensureAdmin();
  if (guard) return { error: guard };

  const parsed = userSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { username, display_name, password, role } = parsed.data;

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: emailForUsername(username),
    password,
    email_confirm: true,
    user_metadata: { username, display_name },
  });
  if (error || !created.user) {
    return { error: error?.message ?? "No se pudo crear el usuario" };
  }

  const { error: pErr } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    display_name,
    role,
    is_active: true,
  });
  if (pErr) {
    // Roll back the orphaned auth user.
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      error: pErr.code === "23505" ? "El usuario ya existe" : pErr.message,
    };
  }

  revalidatePath("/users");
  return {};
}

export async function updateUserAction(
  id: string,
  fields: { display_name: string; role: "admin" | "employee"; password?: string },
): Promise<ActionResult> {
  const guard = await ensureAdmin();
  if (guard) return { error: guard };

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ display_name: fields.display_name, role: fields.role })
    .eq("id", id);
  if (error) return { error: error.message };

  if (fields.password && fields.password.length >= 6) {
    const { error: pwErr } = await admin.auth.admin.updateUserById(id, {
      password: fields.password,
    });
    if (pwErr) return { error: pwErr.message };
  }

  revalidatePath("/users");
  return {};
}

export async function toggleUserActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  const guard = await ensureAdmin();
  if (guard) return { error: guard };

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/users");
  return {};
}
