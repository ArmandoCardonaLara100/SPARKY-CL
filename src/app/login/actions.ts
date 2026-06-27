"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Usuario y contraseña requeridos" };
  }

  const supabase = await createClient();

  // Username -> auth email (security-definer RPC), then standard password sign-in.
  const { data: email, error: rpcError } = await supabase.rpc("email_for_username", {
    p_username: username,
  });

  if (rpcError || !email) {
    return { error: "Usuario o contraseña incorrectos" };
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "Usuario o contraseña incorrectos" };
  }

  redirect("/");
}
