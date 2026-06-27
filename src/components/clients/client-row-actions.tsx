"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Wallet, Pencil, Trash2, Loader2 } from "lucide-react";
import type { Client } from "@/types/db";
import { ClientForm } from "@/components/clients/client-form";
import { deleteClientAction } from "@/app/(app)/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ClientRowActions({
  client,
  isAdmin,
}: {
  client: Client;
  isAdmin: boolean;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onDelete = () => {
    startTransition(async () => {
      const res = await deleteClientAction(client.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Cliente eliminado");
      setConfirmOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon"
        title="Ver perfil"
        nativeButton={false}
        render={<Link href={`/clients/${client.id}`} />}
      >
        <Wallet className="h-4 w-4" />
      </Button>

      <ClientForm
        client={client}
        trigger={
          <Button variant="ghost" size="icon" title="Editar">
            <Pencil className="h-4 w-4" />
          </Button>
        }
      />

      {isAdmin && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <Button
            variant="ghost"
            size="icon"
            title="Eliminar"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Eliminar Cliente</DialogTitle>
              <DialogDescription>
                ¿Está seguro? Se cancelarán los tickets abiertos de este cliente.
                Las facturas se mantienen por cumplimiento legal.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={onDelete} disabled={pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
