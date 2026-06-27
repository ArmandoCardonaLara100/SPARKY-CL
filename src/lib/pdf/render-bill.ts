import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { BillDocument } from "@/lib/pdf/bill-document";
import type { Bill } from "@/types/db";

// Renders a bill to a PDF Buffer. Server-only — uses the Node runtime.
// Calling the component returns its <Document> element directly.
export async function renderBillPdf(bill: Bill): Promise<Buffer> {
  return renderToBuffer(BillDocument({ bill }));
}
