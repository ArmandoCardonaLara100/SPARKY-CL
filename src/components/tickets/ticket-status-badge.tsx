import { Badge } from "@/components/ui/badge";
import type { TicketStatus } from "@/types/db";

const MAP: Record<TicketStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  open: { label: "Pendiente", variant: "secondary" },
  paid: { label: "Pagado", variant: "default" },
  cancelled: { label: "Cancelado", variant: "outline" },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const s = MAP[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
