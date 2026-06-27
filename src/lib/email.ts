import "server-only";
import { Resend } from "resend";
import type { Bill } from "@/types/db";

const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export async function sendBillEmail({
  bill,
  to,
  pdf,
}: {
  bill: Bill;
  to: string;
  pdf: Buffer;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY no está configurada");
  }

  const resend = new Resend(apiKey);
  const from = process.env.RESEND_FROM ?? "Sparky.CL <onboarding@resend.dev>";

  const { error } = await resend.emails.send({
    from,
    to,
    subject: `Factura ${bill.bill_code} — Sparky.CL`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #2b2017;">
        <h2 style="color:#6f5536;">Sparky.CL</h2>
        <p>Hola ${bill.client_name_snapshot},</p>
        <p>Adjuntamos tu comprobante <strong>${bill.bill_code}</strong> por un total de
        <strong>${currency.format(Number(bill.total_amount))}</strong>.</p>
        <p>Gracias por tu preferencia.</p>
      </div>
    `,
    attachments: [
      {
        filename: `${bill.bill_code}.pdf`,
        content: pdf,
      },
    ],
  });

  if (error) {
    throw new Error(error.message);
  }
}
