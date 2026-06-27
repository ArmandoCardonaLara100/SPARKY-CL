"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createBillAction } from "@/app/(app)/bills/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function BillForm({
  ticketId,
  ticketCode,
  trigger,
}: {
  ticketId: number;
  ticketCode: string;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [issuer, setIssuer] = useState("");
  const [receiver, setReceiver] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onSubmit = () => {
    startTransition(async () => {
      const res = await createBillAction({
        ticket_id: ticketId,
        invoice_issuer_name: issuer || undefined,
        invoice_receiver_name: receiver || undefined,
      });
      if (res.error) { toast.error(res.error); return; }
      toast.success(`Factura ${res.data?.bill_code} creada`);
      setOpen(false);
      router.push(`/bills/${res.data?.id}`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Crear Factura</DialogTitle>
          <DialogDescription>
            Genera una factura a partir del ticket {ticketCode}. Los datos del
            cliente se toman del ticket.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="issuer">Emisor (opcional)</Label>
            <Input id="issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="receiver">Receptor (opcional)</Label>
            <Input id="receiver" value={receiver} onChange={(e) => setReceiver(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onSubmit} disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear Factura
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
