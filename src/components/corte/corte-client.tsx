"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/db";
import type { CorteData } from "@/lib/corte";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export function CorteControls({
  data,
  isAdmin,
  availableUsers,
}: {
  data: CorteData;
  isAdmin: boolean;
  availableUsers: { id: string; display_name: string }[];
}) {
  const router = useRouter();

  // Realtime: refresh when payments/tickets change (replaces the old polling).
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    // @supabase/ssr restores the session asynchronously; Realtime needs that
    // auth token attached before subscribing, or postgres_changes RLS checks
    // silently drop every event.
    supabase.auth.getSession().then(() => {
      if (cancelled) return;
      channel = supabase
        .channel("corte-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () =>
          router.refresh(),
        )
        .on("postgres_changes", { event: "*", schema: "public", table: "tickets" }, () =>
          router.refresh(),
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);

  const navigate = (next: { date?: string; userId?: string }) => {
    const params = new URLSearchParams();
    params.set("date", next.date ?? data.date);
    const uid = next.userId ?? data.userId;
    if (uid) params.set("userId", uid);
    router.push(`/corte?${params.toString()}`);
  };

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label htmlFor="corte-date">Fecha</Label>
        <Input
          id="corte-date"
          type="date"
          value={data.date}
          onChange={(e) => navigate({ date: e.target.value })}
          className="w-44"
        />
      </div>

      {isAdmin && availableUsers.length > 0 && (
        <div className="space-y-1">
          <Label>Empleado</Label>
          <Select value={data.userId} onValueChange={(v) => navigate({ userId: v ?? undefined })}>
            <SelectTrigger className="w-56">
              <SelectValue>
                {(v: string) => availableUsers.find((u) => u.id === v)?.display_name}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {availableUsers.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.display_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button variant="ghost" size="icon" title="Actualizar" onClick={() => router.refresh()}>
          <RefreshCw className="h-4 w-4" />
        </Button>

        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>
            <Eye className="h-4 w-4" />
            Vista previa
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Corte de Caja — {data.userName} ({data.date})
              </DialogTitle>
            </DialogHeader>
            <CortePreview data={data} />
          </DialogContent>
        </Dialog>

        <Button
          variant="outline"
          render={
            <a
              href={`/api/corte/pdf?date=${data.date}&userId=${data.userId}`}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <Download className="h-4 w-4" />
          PDF
        </Button>
      </div>
    </div>
  );
}

function CortePreview({ data }: { data: CorteData }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
          <div key={m} className="flex justify-between rounded-md border bg-card px-3 py-2">
            <span className="text-muted-foreground">{PAYMENT_METHOD_LABELS[m]}</span>
            <span className="font-medium">{formatCurrency(data.totals[m])}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-between rounded-md bg-primary px-3 py-2 text-primary-foreground">
        <span className="font-semibold">Total del día</span>
        <span className="font-semibold">{formatCurrency(data.grandTotal)}</span>
      </div>
      <div className="space-y-2">
        {data.tickets.length === 0 ? (
          <p className="text-muted-foreground">Sin tickets en esta fecha.</p>
        ) : (
          data.tickets.map((t) => (
            <div key={t.ticketCode} className="rounded-md border p-3">
              <div className="flex justify-between font-medium">
                <span>{t.ticketCode} · {t.clientName}</span>
                <span>{formatCurrency(t.amount)}</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {t.payments.length === 0 ? (
                  <span className="text-xs text-muted-foreground">Sin pagos hoy</span>
                ) : (
                  t.payments.map((p, i) => (
                    <Badge key={i} variant="secondary">
                      {PAYMENT_METHOD_LABELS[p.method]}: {formatCurrency(p.amount)}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
