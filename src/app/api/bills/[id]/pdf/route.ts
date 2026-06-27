import { createClient } from "@/lib/supabase/server";
import { renderBillPdf } from "@/lib/pdf/render-bill";
import type { Bill } from "@/types/db";

// @react-pdf/renderer needs the Node runtime (not Edge).
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: bill } = await supabase
    .from("bills")
    .select("*")
    .eq("id", Number(id))
    .single();

  if (!bill) {
    return new Response("Factura no encontrada", { status: 404 });
  }

  const pdf = await renderBillPdf(bill as Bill);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${(bill as Bill).bill_code}.pdf"`,
    },
  });
}
