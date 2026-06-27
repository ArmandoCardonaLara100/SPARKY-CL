"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ticketSchema } from "@/lib/schemas";
import type { ActionResult } from "@/lib/action-result";

export async function createTicketAction(
  raw: unknown,
): Promise<ActionResult<{ id: number; ticket_code: string }>> {
  const parsed = ticketSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const input = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_ticket", {
    p_client_id: input.client_id,
    p_items: input.items,
    p_discount_percent: input.discount_percent,
    p_notes: input.notes ?? null,
    p_ticket_date: input.ticket_date ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath("/tickets");
  revalidatePath("/corte");
  return { data: { id: data.id, ticket_code: data.ticket_code } };
}

export async function deleteTicketAction(id: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("tickets").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/tickets");
  revalidatePath("/corte");
  return {};
}
