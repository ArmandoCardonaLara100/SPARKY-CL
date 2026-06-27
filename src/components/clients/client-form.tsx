"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { clientSchema, type ClientInput } from "@/lib/schemas";
import { createClientAction, updateClientAction } from "@/app/(app)/clients/actions";
import type { Client } from "@/types/db";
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

export function ClientForm({
  client,
  trigger,
}: {
  client?: Client;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: client?.name ?? "",
      location: client?.location ?? "",
      email: client?.email ?? "",
      phone: client?.phone ?? "",
      curp: client?.curp ?? "",
      codigo_postal: client?.codigo_postal ?? "",
      regimen_fiscal: client?.regimen_fiscal ?? "",
    },
  });

  const onSubmit = (values: ClientInput) => {
    startTransition(async () => {
      const res = client
        ? await updateClientAction(client.id, values)
        : await createClientAction(values);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(client ? "Cliente actualizado" : "Cliente creado");
      setOpen(false);
      if (!client) reset();
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{client ? "Editar Cliente" : "Nuevo Cliente"}</DialogTitle>
          <DialogDescription>
            {client
              ? "Actualiza los datos del cliente."
              : "Registra un nuevo cliente. Se le asignará el siguiente número."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Nombre *</Label>
            <Input id="name" {...register("name")} />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono</Label>
            <Input id="phone" {...register("phone")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="location">Dirección / Ubicación</Label>
            <Input id="location" {...register("location")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="curp">CURP / RFC</Label>
            <Input id="curp" {...register("curp")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="codigo_postal">Código Postal</Label>
            <Input id="codigo_postal" {...register("codigo_postal")} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="regimen_fiscal">Régimen Fiscal</Label>
            <Input id="regimen_fiscal" {...register("regimen_fiscal")} />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {client ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
