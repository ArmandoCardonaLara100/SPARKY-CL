"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { createTicketAction } from "@/app/(app)/tickets/actions";
import { formatCurrency } from "@/lib/format";
import type { Client, Product } from "@/types/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Line = { key: string; productId: number | null; name: string; price: number };

let counter = 0;
const newLine = (): Line => ({ key: `l${counter++}`, productId: null, name: "", price: 0 });

export function TicketForm({
  clients,
  products,
  trigger,
  defaultClientId,
}: {
  clients: Pick<Client, "id" | "client_number" | "name">[];
  products: Pick<Product, "id" | "name" | "price">[];
  trigger: React.ReactElement;
  defaultClientId?: number;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const [clientId, setClientId] = useState<number | null>(defaultClientId ?? null);
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [discount, setDiscount] = useState("0");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  const discountNum = Math.min(100, Math.max(0, Number(discount) || 0));
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.price, 0), [lines]);
  const total = Math.round(subtotal * (1 - discountNum / 100) * 100) / 100;

  const reset = () => {
    setClientId(defaultClientId ?? null);
    setLines([newLine()]);
    setDiscount("0");
    setDate("");
    setNotes("");
  };

  const setLineProduct = (key: string, productId: number) => {
    const product = products.find((p) => p.id === productId);
    setLines((prev) =>
      prev.map((l) =>
        l.key === key
          ? { ...l, productId, name: product?.name ?? "", price: Number(product?.price ?? 0) }
          : l,
      ),
    );
  };

  const onSubmit = () => {
    if (!clientId) { toast.error("Selecciona un cliente"); return; }
    const items = lines
      .filter((l) => l.productId && l.name)
      .map((l) => ({
        product_id: l.productId,
        product_name: l.name,
        unit_price: l.price,
        quantity: 1,
      }));
    if (items.length === 0) { toast.error("Agrega al menos un producto"); return; }

    startTransition(async () => {
      const res = await createTicketAction({
        client_id: clientId,
        items,
        discount_percent: discountNum,
        notes: notes || undefined,
        ticket_date: date ? new Date(date).toISOString() : undefined,
      });
      if (res.error) { toast.error(res.error); return; }
      toast.success(`Ticket ${res.data?.ticket_code} creado`);
      reset();
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo Ticket</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Select
              value={clientId ? String(clientId) : ""}
              onValueChange={(v) => setClientId(Number(v))}
            >
              <SelectTrigger>
                <SelectValue>
                  {(v: string) => {
                    const c = clients.find((c) => String(c.id) === v);
                    return c ? `#${c.client_number} · ${c.name}` : "Selecciona un cliente";
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    #{c.client_number} · {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Productos / Servicios *</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setLines((prev) => [...prev, newLine()])}
              >
                <Plus className="h-4 w-4" />
                Agregar
              </Button>
            </div>
            <div className="space-y-2">
              {lines.map((line) => (
                <div key={line.key} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Select
                      value={line.productId ? String(line.productId) : ""}
                      onValueChange={(v) => setLineProduct(line.key, Number(v))}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {(v: string) => {
                            const p = products.find((p) => String(p.id) === v);
                            return p ? `${p.name} — ${formatCurrency(p.price)}` : "Selecciona un producto";
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.name} — {formatCurrency(p.price)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-28 rounded-md border bg-muted px-3 py-2 text-right text-sm font-medium">
                    {formatCurrency(line.price)}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      setLines((prev) =>
                        prev.length > 1 ? prev.filter((l) => l.key !== line.key) : prev,
                      )
                    }
                    disabled={lines.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="discount">Descuento (%)</Label>
              <Input
                id="discount"
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ticket-date">Fecha (opcional)</Label>
              <Input
                id="ticket-date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-notes">Notas</Label>
            <Textarea
              id="ticket-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="rounded-lg border bg-card p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Descuento ({discountNum}%)</span>
                <span>−{formatCurrency(subtotal - total)}</span>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onSubmit} disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear Ticket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
