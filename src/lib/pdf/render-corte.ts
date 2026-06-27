import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { CorteDocument } from "@/lib/pdf/corte-document";
import type { CorteData } from "@/lib/corte";

export async function renderCortePdf(data: CorteData): Promise<Buffer> {
  return renderToBuffer(CorteDocument({ data }));
}
