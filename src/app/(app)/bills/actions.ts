"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { billSchema } from "@/lib/schemas";
import { renderBillPdf } from "@/lib/pdf/render-bill";
import { sendBillEmail } from "@/lib/email";
import type { ActionResult } from "@/lib/action-result";
import type { Bill } from "@/types/db";

export async function createBillAction(
  raw: unknown,
): Promise<ActionResult<{ id: number; bill_code: string }>> {
  const parsed = billSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_bill", {
    p_ticket_id: parsed.data.ticket_id,
    p_invoice_issuer_name: parsed.data.invoice_issuer_name ?? null,
    p_invoice_receiver_name: parsed.data.invoice_receiver_name ?? null,
  });
  if (error) return { error: error.message };

  revalidatePath("/bills");
  return { data: { id: data.id, bill_code: data.bill_code } };
}

export async function issueBillAction(id: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("bills")
    .update({ status: "issued", issued_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/bills");
  revalidatePath(`/bills/${id}`);
  return {};
}

export async function sendBillEmailAction(
  id: number,
  toEmail: string,
): Promise<ActionResult> {
  const email = toEmail.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Email inválido" };
  }

  const supabase = await createClient();
  const { data: bill, error } = await supabase.from("bills").select("*").eq("id", id).single();
  if (error || !bill) return { error: "Factura no encontrada" };

  try {
    const pdf = await renderBillPdf(bill as Bill);
    await sendBillEmail({ bill: bill as Bill, to: email, pdf });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo enviar el correo" };
  }

  return {};
}
