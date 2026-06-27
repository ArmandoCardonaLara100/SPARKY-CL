"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { clientSchema, patientSchema, paymentSchema } from "@/lib/schemas";
import type { ActionResult } from "@/lib/action-result";

export async function createClientAction(raw: unknown): Promise<ActionResult<{ id: number }>> {
  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_client", { payload: parsed.data });
  if (error) return { error: error.message };

  revalidatePath("/clients");
  return { data: { id: data.id } };
}

export async function updateClientAction(
  id: number,
  raw: unknown,
): Promise<ActionResult> {
  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const nn = (v?: string) => (v && v.trim() ? v.trim() : null);
  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .update({
      name: parsed.data.name,
      location: nn(parsed.data.location),
      email: nn(parsed.data.email),
      phone: nn(parsed.data.phone),
      curp: nn(parsed.data.curp),
      codigo_postal: nn(parsed.data.codigo_postal),
      regimen_fiscal: nn(parsed.data.regimen_fiscal),
    })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  return {};
}

export async function deleteClientAction(id: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("soft_delete_client", { p_client_id: id });
  if (error) return { error: error.message };

  revalidatePath("/clients");
  return {};
}

export async function addPatientAction(
  clientId: number,
  raw: unknown,
): Promise<ActionResult> {
  const parsed = patientSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("patients").insert({
    client_id: clientId,
    name: parsed.data.name,
    notes: parsed.data.notes ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath(`/clients/${clientId}`);
  return {};
}

export async function deletePatientAction(
  clientId: number,
  patientId: number,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("patients").delete().eq("id", patientId);
  if (error) return { error: error.message };

  revalidatePath(`/clients/${clientId}`);
  return {};
}

export async function registerPaymentAction(
  clientId: number,
  ticketId: number,
  raw: unknown,
): Promise<ActionResult> {
  const parsed = paymentSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("register_payment", {
    p_ticket_id: ticketId,
    p_method: parsed.data.method,
    p_amount: parsed.data.amount,
    p_notes: parsed.data.notes ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath(`/clients/${clientId}`);
  return {};
}

export async function deletePaymentAction(
  clientId: number,
  paymentId: number,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("payments").delete().eq("id", paymentId);
  if (error) return { error: error.message };

  revalidatePath(`/clients/${clientId}`);
  return {};
}
