import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { computeCorte } from "@/lib/corte";
import { renderCortePdf } from "@/lib/pdf/render-corte";
import { mexicoCityToday } from "@/lib/format";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const profile = await getProfile();
  if (!profile) return new Response("No autorizado", { status: 401 });

  const url = new URL(req.url);
  const date = url.searchParams.get("date") || mexicoCityToday();
  const requestedUserId = url.searchParams.get("userId");

  // Employees can only export their own corte.
  const targetUserId =
    requestedUserId && profile.role === "admin" ? requestedUserId : profile.id;

  const supabase = await createClient();
  const data = await computeCorte(supabase, date, targetUserId);
  const pdf = await renderCortePdf(data);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="corte-${date}.pdf"`,
    },
  });
}
