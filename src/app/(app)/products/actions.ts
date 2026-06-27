"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/schemas";
import type { ActionResult } from "@/lib/action-result";

export async function createProductAction(raw: unknown): Promise<ActionResult> {
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("products").insert({
    name: parsed.data.name,
    price: parsed.data.price,
    is_active: parsed.data.is_active,
  });
  if (error) return { error: error.message };

  revalidatePath("/products");
  return {};
}

export async function updateProductAction(
  id: number,
  raw: unknown,
): Promise<ActionResult> {
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({
      name: parsed.data.name,
      price: parsed.data.price,
      is_active: parsed.data.is_active,
    })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/products");
  return {};
}

export async function toggleProductAction(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/products");
  return {};
}
