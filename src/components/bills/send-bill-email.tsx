"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Mail, Loader2 } from "lucide-react";
import { sendBillEmailAction } from "@/app/(app)/bills/actions";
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

export function SendBillEmail({
  billId,
  defaultEmail,
}: {
  billId: number;
  defaultEmail: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [pending, startTransition] = useTransition();

  const onSend = () => {
    startTransition(async () => {
      const res = await sendBillEmailAction(billId, email);
      if (res.error) { toast.error(res.error); return; }
      toast.success("Factura enviada por correo");
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Mail className="h-4 w-4" />
        Enviar por Email
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enviar Factura</DialogTitle>
          <DialogDescription>
            Se enviará el PDF de la factura como adjunto.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="to-email">Correo del destinatario</Label>
          <Input
            id="to-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@correo.com"
          />
        </div>
        <DialogFooter>
          <Button onClick={onSend} disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
