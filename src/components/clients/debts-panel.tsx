"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, Plus, Trash2, Loader2, FileText } from "lucide-react";
import { paymentSchema, type PaymentInput } from "@/lib/schemas";
import { registerPaymentAction, deletePaymentAction } from "@/app/(app)/clients/actions";
import { PAYMENT_METHOD_LABELS, type Payment, type TicketStatus } from "@/types/db";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/dialog";

export type DebtEntry = {
  ticketId: number;
  ticketCode: string;
  billCode: string | null;
  total: number;
  paid: number;
  remaining: number;
  status: TicketStatus;
  createdAt: string;
  payments: Payment[];
};

const STATUS: Record<TicketStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  open: { label: "Pendiente", variant: "secondary" },
  paid: { label: "Pagado", variant: "default" },
  cancelled: { label: "Cancelado", variant: "outline" },
};

export function DebtsPanel({
  clientId,
  debts,
  isAdmin,
}: {
  clientId: number;
  debts: DebtEntry[];
  isAdmin: boolean;
}) {
  const totalRemaining = debts.reduce((s, d) => s + d.remaining, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Adeudos y Pagos</h3>
        <span className="text-sm text-muted-foreground">
          Saldo total:{" "}
          <span className={cn("font-semibold", totalRemaining > 0 ? "text-destructive" : "text-foreground")}>
            {formatCurrency(totalRemaining)}
          </span>
        </span>
      </div>

      {debts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Este cliente no tiene tickets.</p>
      ) : (
        <div className="divide-y rounded-lg border bg-card">
          {debts.map((d) => (
            <DebtRow key={d.ticketId} clientId={clientId} debt={d} isAdmin={isAdmin} />
          ))}
        </div>
      )}
    </div>
  );
}

function DebtRow({
  clientId,
  debt,
  isAdmin,
}: {
  clientId: number;
  debt: DebtEntry;
  isAdmin: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const status = STATUS[debt.status];

  const onDeletePayment = (paymentId: number) => {
    startTransition(async () => {
      const res = await deletePaymentAction(clientId, paymentId);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Pago eliminado");
      router.refresh();
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
        >
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
          />
          <span className="font-medium">{debt.ticketCode}</span>
        </button>
        <Badge variant={status.variant}>{status.label}</Badge>
        {debt.billCode && (
          <Badge variant="outline" className="gap-1">
            <FileText className="h-3 w-3" />
            {debt.billCode}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">{formatDateTime(debt.createdAt)}</span>

        <div className="ml-auto flex items-center gap-4 text-sm">
          <span className="text-muted-foreground">
            {formatCurrency(debt.paid)} / {formatCurrency(debt.total)}
          </span>
          <span
            className={cn(
              "font-semibold",
              debt.remaining > 0 ? "text-destructive" : "text-foreground",
            )}
          >
            {formatCurrency(debt.remaining)}
          </span>
          {debt.status !== "cancelled" && debt.remaining > 0 && (
            <Button size="sm" variant="outline" onClick={() => setPayOpen(true)}>
              <Plus className="h-4 w-4" />
              Pago
            </Button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t bg-muted/30 px-4 py-3">
          {debt.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin pagos registrados.</p>
          ) : (
            <ul className="space-y-2">
              {debt.payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <Badge variant="secondary">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                  <span className="font-medium">{formatCurrency(p.amount)}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(p.paid_at)}
                  </span>
                  {p.notes && (
                    <span className="text-xs text-muted-foreground">· {p.notes}</span>
                  )}
                  {isAdmin && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-auto h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => onDeletePayment(p.id)}
                      disabled={pending}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <PaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        clientId={clientId}
        ticketId={debt.ticketId}
        remaining={debt.remaining}
      />
    </div>
  );
}

function PaymentDialog({
  open,
  onOpenChange,
  clientId,
  ticketId,
  remaining,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clientId: number;
  ticketId: number;
  remaining: number;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PaymentInput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { method: "cash", amount: remaining },
  });
  const method = watch("method");

  const onSubmit = (values: PaymentInput) => {
    startTransition(async () => {
      const res = await registerPaymentAction(clientId, ticketId, values);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Pago registrado");
      reset();
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Pago</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Método de pago</Label>
            <Select value={method} onValueChange={(v) => setValue("method", v as PaymentInput["method"])}>
              <SelectTrigger>
                <SelectValue>
                  {(v: string) => PAYMENT_METHOD_LABELS[v as PaymentInput["method"]]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Monto</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              {...register("amount", { valueAsNumber: true })}
            />
            {errors.amount && (
              <p className="text-xs text-destructive">{errors.amount.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Saldo pendiente: {formatCurrency(remaining)}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pay-notes">Notas</Label>
            <Input id="pay-notes" {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
